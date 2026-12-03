// Pro admin features: analytics, delivery ops, invoices, coupons, notifications, customer CRM, CSV exports
const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { requireAdmin } = require('../middleware/admin');
const { generateInvoice } = require('../utils/invoice');
const { sendInvoiceEmail, sendTestEmail, sendLowStockAlert, sendOrderStatusUpdate } = require('../utils/email');
const { fetchOrderFull, addOrderEvent, num, STATUSES } = require('../utils/helpers');
const router = express.Router();
router.use(requireAdmin);

router.get('/analytics', async (req, res) => {
    try {
        const [daily, pipeline, topProducts, byCategory, newCustomers, couponStats] = await Promise.all([
            db.query(`SELECT TO_CHAR(created_at,'YYYY-MM-DD') AS day, COUNT(*)::int AS orders, COALESCE(SUM(total),0)::float AS revenue FROM orders WHERE created_at > NOW() - INTERVAL '30 days' AND status != 'cancelled' GROUP BY day ORDER BY day`),
            db.query(`SELECT status, COUNT(*)::int AS count FROM orders GROUP BY status`),
            db.query(`SELECT p.id, p.name, p.image_url, SUM(oi.quantity)::int AS qty, SUM(oi.quantity*oi.price)::float AS revenue FROM order_items oi JOIN orders o ON oi.order_id=o.id JOIN products p ON oi.product_id=p.id WHERE o.status != 'cancelled' GROUP BY p.id, p.name, p.image_url ORDER BY revenue DESC LIMIT 6`),
            db.query(`SELECT p.category, SUM(oi.quantity*oi.price)::float AS revenue FROM order_items oi JOIN orders o ON oi.order_id=o.id JOIN products p ON oi.product_id=p.id WHERE o.status != 'cancelled' AND p.category IS NOT NULL GROUP BY p.category ORDER BY revenue DESC`),
            db.query(`SELECT COUNT(*)::int AS count FROM users WHERE created_at > NOW() - INTERVAL '30 days'`),
            db.query(`SELECT COALESCE(SUM(discount),0)::float AS total_discount, COUNT(*) FILTER (WHERE coupon_code IS NOT NULL)::int AS coupon_orders FROM orders WHERE status != 'cancelled'`),
        ]);
        const pipelineMap = {}; STATUSES.forEach((s) => { pipelineMap[s] = 0; }); pipeline.rows.forEach((r) => { pipelineMap[r.status] = r.count; });
        res.json({ daily: daily.rows, pipeline: pipelineMap, topProducts: topProducts.rows, byCategory: byCategory.rows, newCustomers: newCustomers.rows[0].count, couponStats: couponStats.rows[0] });
    } catch (err) { console.error('Analytics error:', err); res.status(500).json({ error: 'Server error.' }); }
});

router.get('/deliveries', async (req, res) => {
    const { status } = req.query; const params = []; let where = "WHERE o.status NOT IN ('cancelled')";
    if (status && STATUSES.includes(status)) { where += ' AND o.status = $1'; params.push(status); }
    try {
        const r = await db.query(`SELECT o.id, o.status, o.total, o.payment_status, o.created_at, o.shipping_address, o.phone, o.delivery_partner, o.tracking_number, o.agent_name, o.agent_phone, o.estimated_delivery, o.delivered_at, u.name AS user_name, (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id=o.id)::int AS item_count, (SELECT SUM(quantity) FROM order_items oi WHERE oi.order_id=o.id)::int AS bag_count FROM orders o JOIN users u ON o.user_id=u.id ${where} ORDER BY o.created_at DESC LIMIT 300`, params);
        res.json({ deliveries: r.rows });
    } catch (err) { console.error('Deliveries error:', err); res.status(500).json({ error: 'Server error.' }); }
});

router.put('/orders/:id/delivery', [
    body('delivery_partner').optional().trim(), body('tracking_number').optional().trim(),
    body('agent_name').optional().trim(), body('agent_phone').optional().trim(),
    body('estimated_delivery').optional({ nullable: true }).isISO8601(),
    body('delivery_notes').optional().trim(), body('notify').optional().isBoolean(),
], async (req, res) => {
    const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { id } = req.params; const { delivery_partner, tracking_number, agent_name, agent_phone, estimated_delivery, delivery_notes, notify } = req.body;
    try {
        const existing = await db.query('SELECT id FROM orders WHERE id=$1', [id]); if (!existing.rows.length) return res.status(404).json({ error: 'Order not found.' });
        await db.query(`UPDATE orders SET delivery_partner=$1, tracking_number=$2, agent_name=$3, agent_phone=$4, estimated_delivery=$5, delivery_notes=$6, updated_at=NOW() WHERE id=$7`, [delivery_partner || null, tracking_number || null, agent_name || null, agent_phone || null, estimated_delivery || null, delivery_notes || null, id]);
        const cur = (await db.query('SELECT status FROM orders WHERE id=$1', [id])).rows[0].status;
        await addOrderEvent(id, cur, `Delivery details updated${delivery_partner ? ' · ' + delivery_partner : ''}${tracking_number ? ' · ' + tracking_number : ''}`, 'admin');
        const order = await fetchOrderFull(id);
        if (notify) { const r = await sendOrderStatusUpdate(order, order.email || order.user_email, order.user_name); return res.json({ order, email: r }); }
        res.json({ order });
    } catch (err) { console.error('Delivery update error:', err); res.status(500).json({ error: 'Server error.' }); }
});

router.get('/orders/:id/events', async (req, res) => {
    try { const r = await db.query('SELECT * FROM order_events WHERE order_id=$1 ORDER BY created_at ASC, id ASC', [req.params.id]); res.json({ events: r.rows }); }
    catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.post('/orders/:id/send-invoice', async (req, res) => {
    try {
        const order = await fetchOrderFull(req.params.id); if (!order) return res.status(404).json({ error: 'Order not found.' });
        const pdf = await generateInvoice(order, { name: order.user_name, email: order.user_email, phone: order.user_phone });
        const r = await sendInvoiceEmail(order, order.email || order.user_email, order.user_name, pdf);
        if (r.success) res.json({ message: 'Invoice emailed successfully.', messageId: r.messageId });
        else res.status(500).json({ error: 'Failed to send invoice email. Check SMTP settings.', details: r.error });
    } catch (err) { console.error('Send invoice error:', err); res.status(500).json({ error: 'Server error.' }); }
});

router.get('/invoices', async (req, res) => {
    const { search = '', page = 1, limit = 25 } = req.query; const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = []; let where = 'WHERE 1=1';
    if (search) { where += ` AND (o.invoice_number ILIKE $1 OR u.name ILIKE $1 OR u.email ILIKE $1 OR o.id::text = $1)`; params.push(`%${search}%`); }
    try {
        const count = await db.query(`SELECT COUNT(*)::int AS total FROM orders o JOIN users u ON o.user_id=u.id ${where}`, params);
        const r = await db.query(`SELECT o.id, o.invoice_number, o.total, o.subtotal, o.discount, o.shipping_fee, o.gst_amount, o.gst_rate, o.payment_status, o.payment_method, o.status, o.created_at, o.coupon_code, u.name AS user_name, u.email AS user_email FROM orders o JOIN users u ON o.user_id=u.id ${where} ORDER BY o.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`, [...params, parseInt(limit), offset]);
        const sums = await db.query(`SELECT COALESCE(SUM(o.total),0)::float AS billed, COALESCE(SUM(o.gst_amount),0)::float AS gst FROM orders o JOIN users u ON o.user_id=u.id ${where} AND o.status != 'cancelled'`, params);
        res.json({ invoices: r.rows, summary: sums.rows[0], pagination: { page: parseInt(page), total: count.rows[0].total, totalPages: Math.ceil(count.rows[0].total / parseInt(limit)) || 1 } });
    } catch (err) { console.error('Invoices error:', err); res.status(500).json({ error: 'Server error.' }); }
});

router.get('/invoices/:id/download', async (req, res) => {
    try {
        const order = await fetchOrderFull(req.params.id); if (!order) return res.status(404).json({ error: 'Order not found.' });
        const pdf = await generateInvoice(order, { name: order.user_name, email: order.user_email, phone: order.user_phone });
        res.setHeader('Content-Type', 'application/pdf'); res.setHeader('Content-Disposition', `attachment; filename="invoice-${order.invoice_number || order.id}.pdf"`); res.send(pdf);
    } catch (err) { console.error('Invoice download error:', err); res.status(500).json({ error: 'Server error.' }); }
});

const csvEscape = (v) => { if (v === null || v === undefined) return ''; const s = String(v).replace(/"/g, '""'); return /[",\n]/.test(s) ? `"${s}"` : s; };
router.get('/export/orders.csv', async (req, res) => {
    try {
        const r = await db.query(`SELECT o.id, o.invoice_number, o.created_at, u.name, u.email, o.phone, o.status, o.payment_status, o.payment_method, o.upi_transaction_id, o.subtotal, o.discount, o.coupon_code, o.shipping_fee, o.gst_amount, o.total, o.shipping_address, o.delivery_partner, o.tracking_number, o.agent_name, o.estimated_delivery, o.delivered_at FROM orders o JOIN users u ON o.user_id=u.id ORDER BY o.created_at DESC`);
        const cols = Object.keys(r.rows[0] || { id: '' }); const csv = [cols.join(','), ...r.rows.map((row) => cols.map((c) => csvEscape(row[c])).join(','))].join('\n');
        res.setHeader('Content-Type', 'text/csv'); res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"'); res.send(csv);
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});
router.get('/export/customers.csv', async (req, res) => {
    try {
        const r = await db.query(`SELECT u.id, u.name, u.email, u.phone, u.created_at, COUNT(o.id)::int AS orders, COALESCE(SUM(o.total) FILTER (WHERE o.status != 'cancelled'),0)::float AS lifetime_value, MAX(o.created_at) AS last_order FROM users u LEFT JOIN orders o ON o.user_id=u.id GROUP BY u.id ORDER BY lifetime_value DESC`);
        const cols = Object.keys(r.rows[0] || { id: '' }); const csv = [cols.join(','), ...r.rows.map((row) => cols.map((c) => csvEscape(row[c])).join(','))].join('\n');
        res.setHeader('Content-Type', 'text/csv'); res.setHeader('Content-Disposition', 'attachment; filename="customers.csv"'); res.send(csv);
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.get('/coupons', async (req, res) => { try { const r = await db.query('SELECT * FROM coupons ORDER BY created_at DESC'); res.json({ coupons: r.rows }); } catch (err) { res.status(500).json({ error: 'Server error.' }); } });
router.post('/coupons', [
    body('code').trim().notEmpty().matches(/^[A-Za-z0-9_-]{3,20}$/).withMessage('Code: 3-20 letters/numbers'),
    body('type').isIn(['percent', 'fixed']), body('value').isFloat({ min: 0.01 }),
    body('min_order').optional().isFloat({ min: 0 }), body('max_discount').optional({ nullable: true }).isFloat({ min: 0 }),
    body('usage_limit').optional({ nullable: true }).isInt({ min: 1 }), body('expires_at').optional({ nullable: true }).isISO8601(),
], async (req, res) => {
    const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { code, description, type, value, min_order = 0, max_discount = null, usage_limit = null, expires_at = null, is_active = true } = req.body;
    try { const r = await db.query(`INSERT INTO coupons (code, description, type, value, min_order, max_discount, usage_limit, expires_at, is_active) VALUES (UPPER($1),$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, [code, description || null, type, value, min_order, max_discount, usage_limit, expires_at, is_active]); res.status(201).json({ coupon: r.rows[0] }); }
    catch (err) { if (err.code === '23505') return res.status(400).json({ error: 'Coupon code already exists.' }); res.status(500).json({ error: 'Server error.' }); }
});
router.put('/coupons/:id', async (req, res) => {
    const { description, type, value, min_order, max_discount, usage_limit, expires_at, is_active } = req.body;
    try { const r = await db.query(`UPDATE coupons SET description=$1, type=$2, value=$3, min_order=$4, max_discount=$5, usage_limit=$6, expires_at=$7, is_active=$8 WHERE id=$9 RETURNING *`, [description || null, type, value, min_order || 0, max_discount || null, usage_limit || null, expires_at || null, is_active !== false, req.params.id]); if (!r.rows.length) return res.status(404).json({ error: 'Coupon not found.' }); res.json({ coupon: r.rows[0] }); }
    catch (err) { res.status(500).json({ error: 'Server error.' }); }
});
router.delete('/coupons/:id', async (req, res) => { try { const r = await db.query('DELETE FROM coupons WHERE id=$1 RETURNING id', [req.params.id]); if (!r.rows.length) return res.status(404).json({ error: 'Coupon not found.' }); res.json({ message: 'Coupon deleted.' }); } catch (err) { res.status(500).json({ error: 'Server error.' }); } });

router.get('/notifications', async (req, res) => {
    const { page = 1, limit = 30, status } = req.query; const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = []; let where = 'WHERE 1=1'; if (status) { where += ' AND status = $1'; params.push(status); }
    try {
        const count = await db.query(`SELECT COUNT(*)::int AS total FROM notification_log ${where}`, params);
        const r = await db.query(`SELECT * FROM notification_log ${where} ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`, [...params, parseInt(limit), offset]);
        res.json({ notifications: r.rows, pagination: { page: parseInt(page), total: count.rows[0].total, totalPages: Math.ceil(count.rows[0].total / parseInt(limit)) || 1 } });
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.post('/settings/test-email', [body('to').isEmail()], async (req, res) => {
    const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const r = await sendTestEmail(req.body.to);
    if (r.success) res.json({ message: `Test email sent to ${req.body.to}.`, messageId: r.messageId });
    else res.status(500).json({ error: 'Test failed: ' + r.error });
});

router.post('/alerts/low-stock', async (req, res) => {
    try {
        const r = await db.query('SELECT id, name, stock FROM products WHERE stock <= 20 ORDER BY stock ASC LIMIT 25');
        if (!r.rows.length) return res.json({ message: 'No low-stock products. All good!' });
        const to = req.body.to || process.env.ADMIN_EMAIL || 'admin@axomdana.in';
        const result = await sendLowStockAlert(to, r.rows);
        if (result.success) res.json({ message: `Low-stock alert sent to ${to} (${r.rows.length} products).` });
        else res.status(500).json({ error: 'Failed to send: ' + result.error });
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.get('/customers/:id', async (req, res) => {
    try {
        const u = await db.query('SELECT id, name, email, phone, is_admin, created_at FROM users WHERE id=$1', [req.params.id]);
        if (!u.rows.length) return res.status(404).json({ error: 'Customer not found.' });
        const [stats, orders, notes, addresses] = await Promise.all([
            db.query(`SELECT COUNT(*)::int AS orders, COALESCE(SUM(total) FILTER (WHERE status != 'cancelled'),0)::float AS lifetime_value, COALESCE(AVG(total) FILTER (WHERE status != 'cancelled'),0)::float AS avg_order, MAX(created_at) AS last_order FROM orders WHERE user_id=$1`, [req.params.id]),
            db.query(`SELECT id, status, total, payment_status, created_at, invoice_number FROM orders WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20`, [req.params.id]),
            db.query('SELECT * FROM customer_notes WHERE user_id=$1 ORDER BY created_at DESC', [req.params.id]),
            db.query('SELECT * FROM user_addresses WHERE user_id=$1 ORDER BY is_default DESC, created_at DESC', [req.params.id]),
        ]);
        res.json({ customer: u.rows[0], stats: stats.rows[0], orders: orders.rows, notes: notes.rows, addresses: addresses.rows });
    } catch (err) { console.error('Customer detail error:', err); res.status(500).json({ error: 'Server error.' }); }
});
router.post('/customers/:id/notes', [body('note').trim().notEmpty()], async (req, res) => {
    const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    try { const r = await db.query('INSERT INTO customer_notes (user_id, note, created_by) VALUES ($1,$2,$3) RETURNING *', [req.params.id, req.body.note, req.user.name || 'Admin']); res.status(201).json({ note: r.rows[0] }); }
    catch (err) { res.status(500).json({ error: 'Server error.' }); }
});
router.delete('/notes/:id', async (req, res) => { try { await db.query('DELETE FROM customer_notes WHERE id=$1', [req.params.id]); res.json({ message: 'Note deleted.' }); } catch (err) { res.status(500).json({ error: 'Server error.' }); } });

module.exports = router;
