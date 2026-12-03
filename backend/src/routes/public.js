const express = require('express');
const db = require('../config/database');
const router = express.Router();
router.get('/hero-slides', async (req, res) => {
    try { const result = await db.query('SELECT * FROM hero_slides WHERE is_active = TRUE ORDER BY sort_order ASC, created_at DESC'); res.json({ slides: result.rows }); }
    catch (err) { console.error('Get hero slides error:', err); res.status(500).json({ error: 'Server error.' }); }
});
const PUBLIC_KEYS = ['hero_tagline','upi_id','upi_name','store_name','store_phone','store_email','store_address','store_url','announcement','shipping_fee','free_shipping_threshold','min_order_qty','gst_rate','support_whatsapp','store_hours','facebook_url','instagram_url','youtube_url'];
router.get('/settings/public', async (req, res) => {
    try { const result = await db.query('SELECT key, value FROM settings WHERE key = ANY($1)', [PUBLIC_KEYS]); const settings = {}; result.rows.forEach((row) => { settings[row.key] = row.value; }); res.json({ settings }); }
    catch (err) { console.error('Get public settings error:', err); res.status(500).json({ error: 'Server error.' }); }
});
module.exports = router;
