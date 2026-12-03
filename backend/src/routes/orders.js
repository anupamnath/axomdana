const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { generateInvoice } = require('../utils/invoice');
const { sendOrderConfirmation, sendOrderStatusUpdate } = require('../utils/email');
const { getSettings, fetchOrderFull, addOrderEvent, computeTotals, num, STATUSES } = require('../utils/helpers');
const router = express.Router();
router.use(authenticate);

const notifyOrderPlaced = async (order, userEmail, userName) => {
    try { const pdf = await generateInvoice(order, { name: userName, email: userEmail }); const res = await sendOrderConfirmation(order, userEmail, userName, pdf); if (!res.success) console.warn(`Order ${order.id}: confirmation email skipped (${res.error})`); }
    catch (err) { console.warn('Confirmation email failed:', err.message); }
};
const notifyStatus = async (order, userEmail, userName) => {
    try { const res = await sendOrderStatusUpdate(order, userEmail, userName); if (!res.success) console.warn(`Order ${order.id}: status email skipped (${res.error})`); }
    catch (err) { console.warn('Status email failed:', err.message); }
};
const resolveCoupon = async (code, subtotal, client) => {
    if (!code) return null;
    const r = await client.query('SELECT * FROM coupons WHERE UPPER(code) = UPPER($1) AND is_active = TRUE', [code.trim()]);
    const c = r.rows[0]; if (!c) return null;
    if (c.expires_at && new Date(c.expires_at) < new Date()) return null;
    if (c.usage_limit && c.used_count >= c.usage_limit) return null;
    if (subtotal < num(c.min_order)) return null;
    return c;
};

router.get('/', async (req, res) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 50);
    const offset = (page - 1) * limit; const status = req.query.status;
    const params = [req.user.id]; let statusClause = '';
    if (status && STATUSES.includes(status)) { statusClause = ' AND o.status = $' + (params.length + 1); params.push(status); }
    try {
        const countRes = await db.query(`SELECT COUNT(*)::int AS total FROM orders o WHERE o.user_id = $1${statusClause}`, params);
        const total = countRes.rows[0].total;
        const result = await db.query(
            `SELECT o.*, json_agg(json_build_object('id', oi.id,'product_id', oi.product_id,'name', p.name,'price', oi.price,'quantity', oi.quantity,'image_url', p.image_url,'slug', p.slug) ORDER BY oi.id) AS items
             FROM orders o JOIN order_items oi ON o.id = oi.order_id JOIN products p ON oi.product_id = p.id
             WHERE o.user_id = $1${statusClause} GROUP BY o.id ORDER BY o.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
            [...params, limit, offset]);
        res.json({ orders: result.rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
    } catch (err) { console.error('Get orders error:', err); res.status(500).json({ error: 'Server error.' }); }
});

router.get('/:id', async (req, res) => {
    try { const order = await fetchOrderFull(req.params.id, req.user.id); if (!order) return res.status(404).json({ error: 'Order not found.' }); res.json({ order }); }
    catch (err) { console.error('Get order error:', err); res.status(500).json({ error: 'Server error.' }); }
});

router.get('/:id/tracking', async (req, res) => {
    try {
        const order = await fetchOrderFull(req.params.id, req.user.id); if (!order) return res.status(404).json({ error: 'Order not found.' });
        res.json({ id: order.id, status: order.status, events: order.events, delivery: { partner: order.delivery_partner, tracking_number: order.tracking_number, agent_name: order.agent_name, agent_phone: order.agent_phone, estimated_delivery: order.estimated_delivery, delivered_at: order.delivered_at } });
    } catch (err) { console.error('Tracking error:', err); res.status(500).json({ error: 'Server error.' }); }
});

const createOrder = async (req, res, { productId = null, quantity = null }) => {
    const { shipping_address, phone, email, coupon_code, delivery_notes } = req.body;
    const client = await db.pool.connect();
    try {
        await client.query('BEGIN');
        const settings = await getSettings();
        const minQty = parseInt(settings.min_order_qty || '5', 10);
        let rows;
        if (productId) {
            const p = await client.query('SELECT id, name, COALESCE(wholesale_price, price) AS price, stock FROM products WHERE id = $1', [productId]);
            if (!p.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Product not found.' }); }
            rows = [{ product_id: p.rows[0].id, name: p.rows[0].name, price: p.rows[0].price, stock: p.rows[0].stock, quantity }];
        } else {
            const c = await client.query(`SELECT ci.product_id, ci.quantity, COALESCE(p.wholesale_price, p.price) AS price, p.stock, p.name FROM cart_items ci JOIN products p ON ci.product_id = p.id WHERE ci.user_id = $1`, [req.user.id]);
            rows = c.rows;
        }
        if (!rows.length) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Cart is empty.' }); }
        let totalQuantity = 0;
        for (const item of rows) {
            if (item.quantity > item.stock) { await client.query('ROLLBACK'); return res.status(400).json({ error: `Insufficient stock for "${item.name}". Available: ${item.stock}` }); }
            totalQuantity += item.quantity;
        }
        if (totalQuantity < minQty) { await client.query('ROLLBACK'); return res.status(400).json({ error: `Minimum order quantity is ${minQty} bags total. Your cart has only ${totalQuantity} bag(s).` }); }
        const subtotal = rows.reduce((s, r) => s + num(r.price) * r.quantity, 0);
        const coupon = await resolveCoupon(coupon_code, subtotal, client);
        if (coupon_code && !coupon) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Coupon is invalid, expired or not applicable to this order.' }); }
        const t = computeTotals(rows, coupon, settings);
        const invoiceNumber = 'INV-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-6);
        const orderResult = await client.query(
            `INSERT INTO orders (user_id, total, subtotal, discount, coupon_code, shipping_fee, gst_rate, gst_amount, shipping_address, phone, email, payment_method, payment_status, invoice_number, delivery_notes)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'upi','pending',$12,$13) RETURNING id`,
            [req.user.id, t.total, t.subtotal, t.discount, coupon ? coupon.code : null, t.shipping_fee, t.gst_rate, t.gst_amount, shipping_address, phone, email, invoiceNumber, delivery_notes || null]);
        const orderId = orderResult.rows[0].id;
        for (const item of rows) {
            await client.query('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1,$2,$3,$4)', [orderId, item.product_id, item.quantity, item.price]);
            await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [item.quantity, item.product_id]);
        }
        if (coupon) await client.query('UPDATE coupons SET used_count = used_count + 1 WHERE id = $1', [coupon.id]);
        if (!productId) await client.query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);
        await client.query("INSERT INTO order_events (order_id, status, note, actor) VALUES ($1,'pending','Order placed successfully. Awaiting confirmation.','customer')", [orderId]);
        await client.query('COMMIT');
        const order = await fetchOrderFull(orderId);
        notifyOrderPlaced(order, email, req.user.name || 'Customer');
        res.status(201).json({ order });
    } catch (err) { await client.query('ROLLBACK'); console.error('Create order error:', err); res.status(500).json({ error: 'Server error.' }); }
    finally { client.release(); }
};

router.post('/', [
    body('shipping_address').trim().notEmpty().withMessage('Shipping address is required'),
    body('phone').trim().matches(/^[+]?[0-9 ]{10,15}$/).withMessage('Enter a valid phone number (10-15 digits)'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('coupon_code').optional().trim(),
], (req, res) => { const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() }); return createOrder(req, res, {}); });

router.post('/buy-now', [
    body('product_id').isInt({ min: 1 }), body('quantity').isInt({ min: 1 }),
    body('shipping_address').trim().notEmpty(), body('phone').trim().matches(/^[+]?[0-9 ]{10,15}$/), body('email').isEmail(),
], (req, res) => { const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() }); return createOrder(req, res, { productId: req.body.product_id, quantity: req.body.quantity }); });

router.put('/:id/payment', [body('payment_status').trim().isIn(['paid', 'failed']), body('upi_transaction_id').optional().trim()], async (req, res) => {
    const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { id } = req.params; const { payment_status, upi_transaction_id } = req.body;
    try {
        const existing = await db.query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [id, req.user.id]);
        if (!existing.rows.length) return res.status(404).json({ error: 'Order not found.' });
        if (existing.rows[0].payment_status === 'paid') return res.status(400).json({ error: 'Payment already completed for this order.' });
        await db.query('UPDATE orders SET payment_status=$1, upi_transaction_id=$2, updated_at=NOW() WHERE id=$3 AND user_id=$4', [payment_status, upi_transaction_id || null, id, req.user.id]);
        if (payment_status === 'paid') {
            await db.query("UPDATE orders SET status='confirmed', updated_at=NOW() WHERE id=$1", [id]);
            await addOrderEvent(id, 'confirmed', 'Payment received via UPI. Order confirmed.', 'customer');
            const o = await fetchOrderFull(id, req.user.id); notifyStatus(o, o.email, o.user_name);
        }
        const order = await fetchOrderFull(id, req.user.id); res.json({ order });
    } catch (err) { console.error('Update payment error:', err); res.status(500).json({ error: 'Server error.' }); }
});

router.post('/:id/cancel', [body('reason').optional().trim()], async (req, res) => {
    const { id } = req.params; const client = await db.pool.connect();
    try {
        const r = await client.query('SELECT * FROM orders WHERE id=$1 AND user_id=$2', [id, req.user.id]);
        if (!r.rows.length) return res.status(404).json({ error: 'Order not found.' });
        const o = r.rows[0];
        if (!['pending', 'confirmed', 'processing'].includes(o.status)) return res.status(400).json({ error: 'This order can no longer be cancelled online. Please contact support.' });
        await client.query('BEGIN');
        const items = await client.query('SELECT product_id, quantity FROM order_items WHERE order_id=$1', [id]);
        for (const it of items.rows) await client.query('UPDATE products SET stock = stock + $1 WHERE id=$2', [it.quantity, it.product_id]);
        await client.query("UPDATE orders SET status='cancelled', cancel_reason=$1, updated_at=NOW() WHERE id=$2", [req.body.reason || 'Cancelled by customer', id]);
        await client.query("INSERT INTO order_events (order_id, status, note, actor) VALUES ($1,'cancelled',$2,'customer')", [id, req.body.reason || 'Cancelled by customer']);
        await client.query('COMMIT');
        const order = await fetchOrderFull(id, req.user.id); notifyStatus(order, order.email, order.user_name); res.json({ order });
    } catch (err) { await client.query('ROLLBACK'); console.error('Cancel order error:', err); res.status(500).json({ error: 'Server error.' }); }
    finally { client.release(); }
});

router.get('/:id/invoice', async (req, res) => {
    try {
        const order = await fetchOrderFull(req.params.id, req.user.id); if (!order) return res.status(404).json({ error: 'Order not found.' });
        const userResult = await db.query('SELECT name, email, phone FROM users WHERE id = $1', [req.user.id]);
        const pdfBuffer = await generateInvoice(order, userResult.rows[0] || {});
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="invoice-${order.invoice_number || order.id}.pdf"`);
        res.setHeader('Content-Length', pdfBuffer.length); res.send(pdfBuffer);
    } catch (err) { console.error('Invoice generation error:', err); res.status(500).json({ error: 'Failed to generate invoice.' }); }
});
module.exports = router;
