const express = require('express');
const db = require('../config/database');
const { STATUS_META } = require('../utils/helpers');
const router = express.Router();
router.get('/:id', async (req, res) => {
    const { id } = req.params;
    const phone = (req.query.phone || '').replace(/\D/g, '').slice(-10);
    if (!/^\d+$/.test(String(id)) || phone.length < 10) return res.status(400).json({ error: 'Enter a valid order ID and the 10-digit phone number used on the order.' });
    try {
        const r = await db.query(
            `SELECT o.id, o.status, o.created_at, o.delivered_at, o.estimated_delivery, o.delivery_partner, o.tracking_number, o.agent_name, o.shipping_address, o.total, o.payment_status, o.invoice_number, RIGHT(REGEXP_REPLACE(COALESCE(o.phone,''), '\\D', '', 'g'), 10) AS phone10 FROM orders o WHERE o.id = $1`, [id]);
        const o = r.rows[0];
        if (!o || o.phone10 !== phone) return res.status(404).json({ error: 'No order found for that ID and phone number combination.' });
        const ev = await db.query('SELECT status, note, created_at FROM order_events WHERE order_id = $1 ORDER BY created_at ASC, id ASC', [id]);
        const items = await db.query('SELECT p.name, oi.quantity FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = $1', [id]);
        res.json({ order: { id: o.id, status: o.status, status_label: (STATUS_META[o.status] || {}).label || o.status, created_at: o.created_at, delivered_at: o.delivered_at, estimated_delivery: o.estimated_delivery, delivery_partner: o.delivery_partner, tracking_number: o.tracking_number, agent_name: o.agent_name, city: (o.shipping_address || '').split(',').slice(-2).join(',').trim(), total: o.total, payment_status: o.payment_status, invoice_number: o.invoice_number, items: items.rows, events: ev.rows } });
    } catch (err) { console.error('Public track error:', err); res.status(500).json({ error: 'Server error.' }); }
});
module.exports = router;
