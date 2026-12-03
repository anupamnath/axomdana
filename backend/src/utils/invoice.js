const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const { getSettings, num, money, numberToWords, STATUS_META } = require('./helpers');
const C = { ink:'#3D2C1E', soft:'#A08B72', line:'#EAD5B8', cream:'#FFF9F0', orange:'#F4772E', green:'#2F7D4F', amber:'#B45309', white:'#FFFFFF', band:'#FFF4E4' };

const generateInvoice = async (order, user = {}, settings = null) => {
    const s = settings || (await getSettings());
    const store = s.store_name || 'Axom Dana LLC';
    const addr = s.store_address || 'Beharbari, Guwahati, Assam, India';
    const gstin = s.gst_number || ''; const storePhone = s.store_phone || '';
    const storeEmail = s.store_email || 'info@axomdana.in';
    const storeUrl = (s.store_url || 'https://axomdana.in').replace(/^https?:\/\//, '');
    const gstRate = num(order.gst_rate != null ? order.gst_rate : s.gst_rate, 0);
    const isTax = gstRate > 0 && gstin;
    const items = order.items || [];
    const subtotal = num(order.subtotal, items.reduce((a, it) => a + num(it.price) * it.quantity, 0));
    const discount = num(order.discount, 0); const shipping = num(order.shipping_fee, 0);
    const gstAmt = num(order.gst_amount, Math.round((subtotal - discount + shipping) * gstRate) / 100);
    const total = num(order.total, subtotal - discount + shipping + gstAmt);
    const paid = (order.payment_status || '').toLowerCase() === 'paid';
    const trackLink = `${s.store_url || 'https://axomdana.in'}/track?id=${order.id}&phone=${encodeURIComponent(order.phone || '')}`;
    let qrBuf = null;
    try { qrBuf = await QRCode.toBuffer(trackLink, { width: 160, margin: 1, color: { dark: '#3D2C1E', light: '#FFFFFF' } }); } catch (_) { }

    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: `Invoice ${order.invoice_number || order.id}`, Author: store } });
            const chunks = [];
            doc.on('data', (c) => chunks.push(c));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.on('error', reject);
            const W = 595.28, M = 48, CW = W - M * 2;
            doc.rect(0, 0, W, 118).fill(C.band);
            doc.circle(M + 22, 52, 22).fill(C.orange);
            doc.fillColor(C.white).font('Helvetica-Bold').fontSize(16).text('AD', M + 10, 44, { width: 24, align: 'center' });
            doc.fillColor(C.ink).font('Helvetica-Bold').fontSize(20).text(store.toUpperCase(), M + 56, 32);
            doc.fillColor(C.soft).font('Helvetica').fontSize(8.5)
                .text(addr, M + 56, 58, { width: 260 })
                .text(`${storePhone ? 'Ph: ' + storePhone + '  ·  ' : ''}${storeEmail}`, M + 56, 72, { width: 280 })
                .text(`${gstin ? 'GSTIN: ' + gstin + '  ·  ' : ''}${storeUrl}`, M + 56, 86, { width: 280 });
            doc.fillColor(C.orange).font('Helvetica-Bold').fontSize(20).text(isTax ? 'TAX INVOICE' : 'INVOICE', W - M - 200, 30, { width: 200, align: 'right' });
            doc.fillColor(C.ink).font('Helvetica-Bold').fontSize(10).text(order.invoice_number || 'INV-' + String(order.id).padStart(6, '0'), W - M - 200, 58, { width: 200, align: 'right' });
            doc.fillColor(C.soft).font('Helvetica').fontSize(8.5)
                .text(`Date: ${new Date(order.created_at || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`, W - M - 200, 74, { width: 200, align: 'right' })
                .text(`Order: #${order.id}`, W - M - 200, 88, { width: 200, align: 'right' });
            let y = 138; const boxW = (CW - 14) / 2;
            doc.roundedRect(M, y, boxW, 92, 8).fillAndStroke(C.cream, C.line);
            doc.roundedRect(M + boxW + 14, y, boxW, 92, 8).fillAndStroke(C.cream, C.line);
            doc.fillColor(C.orange).font('Helvetica-Bold').fontSize(9).text('BILL TO', M + 12, y + 10);
            doc.fillColor(C.ink).font('Helvetica-Bold').fontSize(10).text(user.name || order.user_name || 'Customer', M + 12, y + 26, { width: boxW - 24 });
            doc.fillColor(C.soft).font('Helvetica').fontSize(8.5)
                .text(order.email || user.email || '', M + 12, y + 42, { width: boxW - 24 })
                .text(order.phone || user.phone || '', M + 12, y + 55, { width: boxW - 24 })
                .text(order.shipping_address || '', M + 12, y + 68, { width: boxW - 24, height: 22, ellipsis: true });
            const px = M + boxW + 26;
            doc.fillColor(C.orange).font('Helvetica-Bold').fontSize(9).text('PAYMENT', px, y + 10);
            doc.fillColor(C.ink).font('Helvetica').fontSize(8.5)
                .text(`Method: ${(order.payment_method || 'UPI').toUpperCase()}`, px, y + 26)
                .text(`Status: ${(order.payment_status || 'pending').toUpperCase()}`, px, y + 40)
                .text(`Txn ID: ${order.upi_transaction_id || '—'}`, px, y + 54, { width: boxW - 24 })
                .text(`Status: ${(STATUS_META[order.status] || {}).label || order.status || '—'}`, px, y + 68);
            y = 250;
            const cols = { no: M, name: M + 26, qty: M + 330, rate: M + 385, amt: M + 455 };
            const header = () => {
                doc.roundedRect(M, y, CW, 22, 5).fill(C.orange);
                doc.fillColor(C.white).font('Helvetica-Bold').fontSize(8.5);
                doc.text('#', cols.no + 8, y + 7).text('ITEM', cols.name, y + 7).text('QTY', cols.qty, y + 7, { width: 40, align: 'center' }).text('RATE', cols.rate, y + 7, { width: 60, align: 'right' }).text('AMOUNT', cols.amt, y + 7, { width: CW - 455 + M - 8, align: 'right' });
                y += 28;
            };
            header(); doc.font('Helvetica').fontSize(9);
            items.forEach((it, i) => {
                if (y > 700) { doc.addPage(); y = 48; header(); doc.font('Helvetica').fontSize(9); }
                if (i % 2 === 0) doc.rect(M, y - 4, CW, 22).fill(C.cream);
                const amount = num(it.price) * it.quantity;
                doc.fillColor(C.soft).text(String(i + 1), cols.no + 8, y);
                doc.fillColor(C.ink).text(it.name || `Product #${it.product_id}`, cols.name, y, { width: 295, height: 14, ellipsis: true });
                doc.text(String(it.quantity), cols.qty, y, { width: 40, align: 'center' });
                doc.text(num(it.price).toFixed(2), cols.rate, y, { width: 60, align: 'right' });
                doc.font('Helvetica-Bold').text(amount.toFixed(2), cols.amt, y, { width: CW - 455 + M - 8, align: 'right' }).font('Helvetica');
                y += 22;
            });
            doc.moveTo(M, y).lineTo(W - M, y).strokeColor(C.line).stroke(); y += 14;
            const tX = M + 300, tW = CW - 300;
            const line = (label, val, bold = false, color = C.ink) => { doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9).fillColor(C.soft).text(label, tX, y, { width: 110 }); doc.fillColor(color).font(bold ? 'Helvetica-Bold' : 'Helvetica').text(val, tX + 110, y, { width: tW - 110, align: 'right' }); y += 16; };
            line('Subtotal', money(subtotal));
            if (discount > 0) line(`Discount${order.coupon_code ? ' (' + order.coupon_code + ')' : ''}`, '- ' + money(discount), false, C.green);
            if (shipping > 0) line('Delivery', money(shipping));
            if (gstAmt > 0) { line(`CGST @ ${gstRate / 2}%`, money(gstAmt / 2)); line(`SGST @ ${gstRate / 2}%`, money(gstAmt / 2)); }
            doc.roundedRect(tX - 8, y - 3, tW + 8, 26, 6).fill(C.orange);
            doc.fillColor(C.white).font('Helvetica-Bold').fontSize(11).text('GRAND TOTAL', tX, y + 5, { width: 120 }).text(money(total), tX + 110, y + 4, { width: tW - 110, align: 'right' });
            let ly = 250 + 28 + items.length * 22 + 14; if (ly > 690) ly = 690;
            doc.fillColor(C.soft).font('Helvetica-Bold').fontSize(8).text('AMOUNT IN WORDS', M, ly);
            doc.fillColor(C.ink).font('Helvetica-Oblique').fontSize(9).text(numberToWords(total), M, ly + 13, { width: 280 });
            const stampY = ly + 52;
            doc.roundedRect(M, stampY, 92, 26, 13).lineWidth(1.5).strokeColor(paid ? C.green : C.amber).stroke();
            doc.fillColor(paid ? C.green : C.amber).font('Helvetica-Bold').fontSize(11).text(paid ? '✓ PAID' : 'PAYMENT DUE', M, stampY + 7, { width: 92, align: 'center' });
            const fy = Math.min(Math.max(y + 40, stampY + 60), 730);
            if (qrBuf) { doc.image(qrBuf, M, fy, { width: 64 }); doc.fillColor(C.soft).font('Helvetica').fontSize(7).text('Scan to track order', M, fy + 68, { width: 70, align: 'center' }); }
            doc.fillColor(C.soft).font('Helvetica-Bold').fontSize(8).text('TERMS', M + 90, fy);
            doc.font('Helvetica').fontSize(7.5).text('Replacement policy for damaged/incorrect items reported within 48 hours of delivery. Store feed in a cool, dry place. Computer-generated invoice.', M + 90, fy + 12, { width: 250 });
            doc.moveTo(W - M - 150, fy + 44).lineTo(W - M, fy + 44).strokeColor(C.line).stroke();
            doc.fillColor(C.ink).font('Helvetica-Bold').fontSize(8).text(`For ${store}`, W - M - 150, fy + 50, { width: 150, align: 'center' });
            doc.fillColor(C.soft).font('Helvetica').fontSize(7).text('Authorised Signatory', W - M - 150, fy + 62, { width: 150, align: 'center' });
            doc.fillColor(C.soft).font('Helvetica').fontSize(7).text(`${store} · ${addr} · ${storeEmail}`, M, 812, { width: CW, align: 'center' });
            doc.end();
        } catch (e) { reject(e); }
    });
};
module.exports = { generateInvoice };
