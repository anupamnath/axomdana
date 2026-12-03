const nodemailer = require('nodemailer');
const db = require('../config/database');
const { getSettings, STATUS_META, money, num } = require('./helpers');

const getTransporter = async () => {
    const s = await getSettings();
    let cfg = null;
    try { cfg = s.smtp_config ? JSON.parse(s.smtp_config) : null; } catch (_) { }
    if (!cfg || !cfg.host || !cfg.port) {
        if (process.env.SMTP_HOST) cfg = { host: process.env.SMTP_HOST, port: process.env.SMTP_PORT || 587, user: process.env.SMTP_USER, pass: process.env.SMTP_PASS };
        else return null;
    }
    if (!cfg.host || !cfg.port || !cfg.user || !cfg.pass) return null;
    return nodemailer.createTransport({ host: cfg.host, port: parseInt(cfg.port), secure: parseInt(cfg.port) === 465, auth: { user: cfg.user, pass: cfg.pass }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000 });
};

const logNotification = async ({ order_id = null, recipient, subject, status, error = null }) => {
    try { await db.query("INSERT INTO notification_log (order_id, channel, recipient, subject, status, error) VALUES ($1,'email',$2,$3,$4,$5)", [order_id, recipient, subject, status, error]); } catch (_) { }
};

const sendEmail = async ({ to, subject, html, text, attachments, order_id = null }) => {
    const s = await getSettings(); const storeName = s.store_name || 'Axom Dana';
    try {
        const transport = await getTransporter();
        if (!transport) { await logNotification({ order_id, recipient: to, subject, status: 'skipped', error: 'SMTP not configured' }); return { success: false, error: 'SMTP not configured' }; }
        const fromEmail = s.smtp_from_email || process.env.SMTP_FROM || 'noreply@axomdana.in';
        const info = await transport.sendMail({ from: `"${storeName}" <${fromEmail}>`, to, subject, text: text || subject, html, ...(attachments && attachments.length ? { attachments } : {}) });
        await logNotification({ order_id, recipient: to, subject, status: 'sent' });
        return { success: true, messageId: info.messageId };
    } catch (err) { await logNotification({ order_id, recipient: to, subject, status: 'failed', error: err.message }); return { success: false, error: err.message }; }
};

const shell = (s, inner, preheader = '') => {
    const store = s.store_name || 'Axom Dana'; const addr = s.store_address || 'Beharbari, Guwahati, Assam, India';
    const phone = s.store_phone || ''; const url = s.store_url || 'https://axomdana.in';
    return `<!doctype html><html><body style="margin:0;padding:0;background:#FFF4E4;font-family:'Segoe UI',Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;">${preheader}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF4E4;padding:24px 12px;"><tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:20px;overflow:hidden;border:1px solid #F3E2CB;">
        <tr><td style="background:#F4772E;padding:22px 32px;"><span style="font-size:22px;font-weight:800;color:#fff;">🌾 ${store}</span><span style="float:right;font-size:12px;color:#FFE3CC;padding-top:8px;">Premium Animal Nutrition</span></td></tr>
        <tr><td style="padding:32px;">${inner}</td></tr>
        <tr><td style="background:#3D2C1E;padding:22px 32px;text-align:center;">
          <p style="margin:0 0 6px;color:#FFF4E4;font-size:13px;font-weight:700;">${store}</p>
          <p style="margin:0;color:#C9B49C;font-size:12px;">${addr}${phone ? ' · ' + phone : ''}</p>
          <p style="margin:8px 0 0;"><a href="${url}" style="color:#FFC94D;font-size:12px;text-decoration:none;">${url.replace(/^https?:\/\//, '')}</a></p>
        </td></tr></table></td></tr></table></body></html>`;
};

const itemsTable = (order) => {
    const rows = (order.items || []).map((it) => `<tr><td style="padding:9px 10px;border-bottom:1px solid #F3E2CB;font-size:13px;color:#3D2C1E;">${it.name}<br/><span style="color:#A08B72;font-size:11px;">₹${num(it.price).toFixed(2)} × ${it.quantity}</span></td><td align="right" style="padding:9px 10px;border-bottom:1px solid #F3E2CB;font-size:13px;font-weight:700;color:#3D2C1E;">${money(num(it.price) * it.quantity)}</td></tr>`).join('');
    const extras = [];
    if (num(order.discount) > 0) extras.push(['Discount' + (order.coupon_code ? ` (${order.coupon_code})` : ''), '-' + money(order.discount)]);
    if (num(order.shipping_fee) > 0) extras.push(['Delivery', money(order.shipping_fee)]);
    if (num(order.gst_amount) > 0) extras.push([`GST (${num(order.gst_rate)}%)`, money(order.gst_amount)]);
    const extraRows = extras.map(([k, v]) => `<tr><td style="padding:6px 10px;font-size:12px;color:#A08B72;">${k}</td><td align="right" style="padding:6px 10px;font-size:12px;color:#3D2C1E;">${v}</td></tr>`).join('');
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF9F0;border:1px dashed #EAD5B8;border-radius:14px;margin:18px 0;">${rows}${extraRows}<tr><td style="padding:12px 10px;font-size:14px;font-weight:800;color:#3D2C1E;">Total</td><td align="right" style="padding:12px 10px;font-size:14px;font-weight:800;color:#F4772E;">${money(order.total)}</td></tr></table>`;
};
const btn = (url, label) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px auto;"><tr><td style="background:#F4772E;border-radius:999px;"><a href="${url}" style="display:inline-block;padding:13px 34px;color:#fff;font-size:14px;font-weight:800;text-decoration:none;">${label}</a></td></tr></table>`;
const trackUrl = (s, order) => `${s.store_url || 'https://axomdana.in'}/track?id=${order.id}&phone=${encodeURIComponent(order.phone || '')}`;

const sendOrderConfirmation = async (order, userEmail, userName, invoicePdf = null) => {
    const s = await getSettings();
    const inner = `<div style="text-align:center;font-size:44px;">🧾</div><h1 style="text-align:center;color:#3D2C1E;font-size:22px;margin:10px 0 4px;">Order Confirmed!</h1><p style="text-align:center;color:#A08B72;font-size:14px;margin:0 0 6px;">Thank you, ${userName || 'friend'}! We've received order <b>#${order.id}</b>.</p>${itemsTable(order)}<p style="font-size:13px;color:#A08B72;margin:4px 0;"><b style="color:#3D2C1E;">Deliver to:</b> ${order.shipping_address || ''}</p><p style="font-size:13px;color:#A08B72;margin:4px 0;"><b style="color:#3D2C1E;">Payment:</b> ${(order.payment_method || 'UPI').toUpperCase()} · ${order.payment_status || 'pending'}</p>${btn(trackUrl(s, order), 'Track My Order')}${invoicePdf ? '<p style="text-align:center;font-size:12px;color:#A08B72;">📎 Your invoice is attached.</p>' : ''}`;
    return sendEmail({ to: userEmail, order_id: order.id, subject: `Order #${order.id} confirmed · ${s.store_name || 'Axom Dana'}`, html: shell(s, inner, `Order #${order.id} confirmed`), ...(invoicePdf ? { attachments: [{ filename: `Invoice-${order.invoice_number || order.id}.pdf`, content: invoicePdf, contentType: 'application/pdf' }] } : {}) });
};

const STAGE_COPY = {
    confirmed: ['Your order is confirmed', 'Payment verified and your feed is being reserved.'],
    processing: ['We are packing your order', 'Our team is weighing, packing and quality-checking your bags.'],
    shipped: ['Your order has shipped', 'Your consignment has left our Guwahati warehouse.'],
    out_for_delivery: ['Out for delivery today', 'Our delivery partner is on the way. Please keep your phone handy.'],
    delivered: ['Delivered. Enjoy!', 'Your order was delivered successfully.'],
    cancelled: ['Order cancelled', 'This order has been cancelled. Any payment will be refunded per policy.'],
    pending: ['Order received', 'We have received your order and it is awaiting confirmation.'],
};
const sendOrderStatusUpdate = async (order, userEmail, userName) => {
    const s = await getSettings(); const meta = STATUS_META[order.status] || { label: order.status, emoji: '📋' };
    const [title, copy] = STAGE_COPY[order.status] || ['Order update', 'Your order status was updated.'];
    const steps = ['pending','confirmed','processing','shipped','out_for_delivery','delivered']; const idx = steps.indexOf(order.status);
    const bar = steps.map((st, i) => { const done = order.status === 'cancelled' ? false : i <= idx; return `<td align="center" style="padding:0 2px;"><div style="width:34px;height:6px;border-radius:3px;background:${done ? '#F4772E' : '#F3E2CB'};"></div><div style="font-size:9px;color:${done ? '#3D2C1E' : '#C9B49C'};margin-top:4px;">${STATUS_META[st].label}</div></td>`; }).join('');
    const delivery = (order.delivery_partner || order.tracking_number || order.agent_name) ? `<table role="presentation" width="100%" style="background:#FFF9F0;border:1px dashed #EAD5B8;border-radius:14px;margin:16px 0;"><tr><td style="padding:14px 16px;font-size:13px;color:#3D2C1E;">${order.delivery_partner ? `<b>Partner:</b> ${order.delivery_partner}<br/>` : ''}${order.tracking_number ? `<b>Tracking #:</b> ${order.tracking_number}<br/>` : ''}${order.agent_name ? `<b>Agent:</b> ${order.agent_name}${order.agent_phone ? ' · ' + order.agent_phone : ''}<br/>` : ''}${order.estimated_delivery ? `<b>Expected:</b> ${new Date(order.estimated_delivery).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</td></tr></table>` : '';
    const inner = `<div style="text-align:center;font-size:44px;">${meta.emoji}</div><h1 style="text-align:center;color:#3D2C1E;font-size:21px;margin:10px 0 4px;">${title}</h1><p style="text-align:center;color:#A08B72;font-size:14px;margin:0 0 14px;">Hi ${userName || 'friend'}, order <b>#${order.id}</b> — ${copy}</p>${order.status !== 'cancelled' ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${bar}</tr></table>` : ''}${delivery}${btn(trackUrl(s, order), 'View Live Tracking')}`;
    return sendEmail({ to: userEmail, order_id: order.id, subject: `${meta.emoji} Order #${order.id}: ${meta.label} · ${s.store_name || 'Axom Dana'}`, html: shell(s, inner, `Order #${order.id} is now ${meta.label}`) });
};

const sendInvoiceEmail = async (order, userEmail, userName, pdf) => {
    const s = await getSettings();
    const inner = `<div style="text-align:center;font-size:44px;">📄</div><h1 style="text-align:center;color:#3D2C1E;font-size:21px;margin:10px 0 4px;">Your Invoice ${order.invoice_number || '#' + order.id}</h1><p style="text-align:center;color:#A08B72;font-size:14px;">Hi ${userName || 'friend'}, your invoice for order <b>#${order.id}</b> is attached.</p>${itemsTable(order)}${btn(trackUrl(s, order), 'View Order')}`;
    return sendEmail({ to: userEmail, order_id: order.id, subject: `Invoice ${order.invoice_number || '#' + order.id} · ${s.store_name || 'Axom Dana'}`, html: shell(s, inner, 'Your invoice is attached'), attachments: [{ filename: `Invoice-${order.invoice_number || order.id}.pdf`, content: pdf, contentType: 'application/pdf' }] });
};
const sendTestEmail = async (to) => {
    const s = await getSettings();
    const inner = `<div style="text-align:center;font-size:44px;">✅</div><h1 style="text-align:center;color:#2F7D4F;font-size:21px;">SMTP is working!</h1><p style="text-align:center;color:#A08B72;font-size:14px;">Test email from your ${s.store_name || 'Axom Dana'} store.</p>`;
    return sendEmail({ to, subject: `✅ SMTP test · ${s.store_name || 'Axom Dana'}`, html: shell(s, inner, 'SMTP test') });
};
const sendLowStockAlert = async (to, products) => {
    const s = await getSettings();
    const rows = products.map((p) => `<tr><td style="padding:8px 10px;border-bottom:1px solid #F3E2CB;font-size:13px;">${p.name}</td><td align="right" style="padding:8px 10px;border-bottom:1px solid #F3E2CB;font-size:13px;font-weight:800;color:${p.stock === 0 ? '#DC2626' : '#B45309'};">${p.stock} left</td></tr>`).join('');
    const inner = `<h1 style="color:#3D2C1E;font-size:20px;">⚠️ Low stock alert</h1><table role="presentation" width="100%" style="background:#FFF9F0;border-radius:14px;">${rows}</table>`;
    return sendEmail({ to, subject: `⚠️ Low stock: ${products.length} product(s)`, html: shell(s, inner, 'Low stock alert') });
};
module.exports = { sendEmail, sendOrderConfirmation, sendOrderStatusUpdate, sendInvoiceEmail, sendTestEmail, sendLowStockAlert, getTransporter };
