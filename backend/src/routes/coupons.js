const express = require('express');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { num } = require('../utils/helpers');
const router = express.Router();
router.post('/validate', authenticate, async (req, res) => {
    const { code, subtotal } = req.body;
    if (!code) return res.status(400).json({ error: 'Coupon code is required.' });
    try {
        const r = await db.query('SELECT * FROM coupons WHERE UPPER(code) = UPPER($1)', [code.trim()]);
        const c = r.rows[0];
        if (!c || !c.is_active) return res.status(404).json({ error: 'Invalid coupon code.' });
        if (c.expires_at && new Date(c.expires_at) < new Date()) return res.status(400).json({ error: 'This coupon has expired.' });
        if (c.usage_limit && c.used_count >= c.usage_limit) return res.status(400).json({ error: 'This coupon has reached its usage limit.' });
        const sub = num(subtotal);
        if (sub < num(c.min_order)) return res.status(400).json({ error: `Add items worth ₹${num(c.min_order).toFixed(0)} or more to use this coupon.` });
        let discount = c.type === 'percent' ? sub * num(c.value) / 100 : num(c.value);
        if (c.max_discount) discount = Math.min(discount, num(c.max_discount));
        discount = Math.min(discount, sub);
        res.json({ coupon: { code: c.code, type: c.type, value: num(c.value), description: c.description }, discount: Math.round(discount * 100) / 100 });
    } catch (err) { console.error('Coupon validate error:', err); res.status(500).json({ error: 'Server error.' }); }
});
router.get('/active', async (req, res) => {
    try {
        const r = await db.query(`SELECT code, description, type, value, min_order, max_discount, expires_at FROM coupons WHERE is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW()) AND (usage_limit IS NULL OR used_count < usage_limit) ORDER BY created_at DESC LIMIT 5`);
        res.json({ coupons: r.rows });
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});
module.exports = router;
