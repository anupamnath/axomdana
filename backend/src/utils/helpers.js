const db = require('../config/database');
let cache = { at: 0, data: null };
const getSettings = async (force = false) => {
    if (!force && cache.data && Date.now() - cache.at < 15000) return cache.data;
    const r = await db.query('SELECT key, value FROM settings');
    const s = {}; r.rows.forEach((row) => { s[row.key] = row.value; });
    cache = { at: Date.now(), data: s }; return s;
};
const bustSettings = () => { cache = { at: 0, data: null }; };
const num = (v, d = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
const money = (v) => '\u20b9' + num(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const STATUSES = ['pending','confirmed','processing','shipped','out_for_delivery','delivered','cancelled'];
const STATUS_META = {
    pending:{label:'Order Placed',emoji:'\U0001f9fe',color:'#B45309',step:0},
    confirmed:{label:'Confirmed',emoji:'\u2705',color:'#2F7D4F',step:1},
    processing:{label:'Packing',emoji:'\U0001f4e6',color:'#0E7490',step:2},
    shipped:{label:'Shipped',emoji:'\U0001f69a',color:'#7C3AED',step:3},
    out_for_delivery:{label:'Out for Delivery',emoji:'\U0001f6f5',color:'#F4772E',step:4},
    delivered:{label:'Delivered',emoji:'\U0001f389',color:'#15803D',step:5},
    cancelled:{label:'Cancelled',emoji:'\u2716\ufe0f',color:'#DC2626',step:-1},
};
const fetchOrderFull = async (orderId, userId = null) => {
    const params = [orderId]; let userClause = '';
    if (userId) { userClause = ' AND o.user_id = $2'; params.push(userId); }
    const result = await db.query(
        `SELECT o.*, u.name AS user_name, u.email AS user_email, u.phone AS user_phone,
            COALESCE(json_agg(json_build_object('id', oi.id,'product_id', oi.product_id,'name', p.name,'price', oi.price,'quantity', oi.quantity,'image_url', p.image_url,'slug', p.slug,'category', p.category) ORDER BY oi.id) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
         FROM orders o JOIN users u ON o.user_id = u.id
         LEFT JOIN order_items oi ON o.id = oi.order_id LEFT JOIN products p ON oi.product_id = p.id
         WHERE o.id = $1${userClause} GROUP BY o.id, u.name, u.email, u.phone`, params);
    const order = result.rows[0]; if (!order) return null;
    const ev = await db.query('SELECT * FROM order_events WHERE order_id = $1 ORDER BY created_at ASC, id ASC', [orderId]);
    order.events = ev.rows; return order;
};
const addOrderEvent = async (orderId, status, note = null, actor = 'admin') => {
    await db.query('INSERT INTO order_events (order_id, status, note, actor) VALUES ($1,$2,$3,$4)', [orderId, status, note, actor]);
};
const computeTotals = (rows, coupon, settings) => {
    const subtotal = rows.reduce((s, r) => s + num(r.price) * r.quantity, 0);
    let discount = 0;
    if (coupon && subtotal >= num(coupon.min_order)) {
        discount = coupon.type === 'percent' ? subtotal * num(coupon.value) / 100 : num(coupon.value);
        if (coupon.max_discount) discount = Math.min(discount, num(coupon.max_discount));
        discount = Math.min(discount, subtotal);
    }
    const freeAbove = num(settings.free_shipping_threshold, 0);
    let shipping = num(settings.shipping_fee, 0);
    if (freeAbove > 0 && subtotal - discount >= freeAbove) shipping = 0;
    const gstRate = num(settings.gst_rate, 0);
    const taxable = subtotal - discount + shipping;
    const gst = Math.round(taxable * gstRate) / 100;
    const total = Math.round((taxable + gst) * 100) / 100;
    return { subtotal: Math.round(subtotal*100)/100, discount: Math.round(discount*100)/100, shipping_fee: shipping, gst_rate: gstRate, gst_amount: gst, total };
};
const numberToWords = (n) => {
    n = Math.round(num(n)); if (n === 0) return 'Zero Rupees Only';
    const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
    const b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
    const two=(x)=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:'');
    const three=(x)=>{const h=Math.floor(x/100),r=x%100;return (h?a[h]+' Hundred'+(r?' ':''):'')+(r?two(r):'');};
    let out=''; const crore=Math.floor(n/10000000);n%=10000000;const lakh=Math.floor(n/100000);n%=100000;const thousand=Math.floor(n/1000);n%=1000;
    if(crore)out+=three(crore)+' Crore ';if(lakh)out+=three(lakh)+' Lakh ';if(thousand)out+=three(thousand)+' Thousand ';if(n)out+=three(n);
    return out.trim()+' Rupees Only';
};
module.exports = { getSettings, bustSettings, num, money, STATUSES, STATUS_META, fetchOrderFull, addOrderEvent, computeTotals, numberToWords };
