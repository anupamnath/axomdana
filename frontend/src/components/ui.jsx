import { useEffect, useState } from 'react';
export const money = (v) => '₹' + Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const priceOf = (p) => parseFloat(p.wholesale_price ?? p.price ?? 0);
export const mrpOf = (p) => parseFloat(p.mrp ?? p.wholesale_price ?? p.price ?? 0);

export function Price({ product, big }) {
    const price = priceOf(product), mrp = mrpOf(product);
    return (<span><span className="price" style={big ? { fontSize: 30 } : null}>{money(price)}</span>{mrp > price && <span className="mrp">{money(mrp)}</span>}</span>);
}
export function Rating({ value = 0, count }) {
    const v = Math.round(value);
    return <span className="rating">{'★★★★★'.slice(0, v)}{'☆☆☆☆☆'.slice(0, 5 - v)}{count != null && <span className="muted" style={{ fontSize: 12 }}> ({count})</span>}</span>;
}
export function QtyPicker({ value, onChange, min = 1, max = 999 }) {
    return (
        <div className="qty">
            <button onClick={() => onChange(Math.max(min, value - 1))} aria-label="decrease">−</button>
            <span>{value}</span>
            <button onClick={() => onChange(Math.min(max, value + 1))} aria-label="increase">+</button>
        </div>
    );
}
const STATUS_LABEL = { pending: 'Order Placed', confirmed: 'Confirmed', processing: 'Packing', shipped: 'Shipped', out_for_delivery: 'Out for Delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
export function StatusBadge({ status }) {
    return <span className={`status status-${status}`}>{STATUS_LABEL[status] || status}</span>;
}
export const Spinner = () => <div className="spinner" />;
export function Empty({ icon = '🐾', title = 'Nothing here yet', sub }) {
    return <div className="empty"><div className="ic">{icon}</div><h3>{title}</h3>{sub && <p>{sub}</p>}</div>;
}
export function Modal({ open, onClose, title, children, wide }) {
    if (!open) return null;
    return (
        <div className="overlay" onClick={onClose}>
            <div className="modal" style={wide ? { maxWidth: 820 } : null} onClick={(e) => e.stopPropagation()}>
                <div className="flex between center" style={{ marginBottom: 16 }}>
                    <h3>{title}</h3>
                    <button className="icon-btn" onClick={onClose}>✕</button>
                </div>
                {children}
            </div>
        </div>
    );
}
export function SectionHead({ eyebrow, title, sub }) {
    return <div className="section-head">{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2>{sub && <p>{sub}</p>}</div>;
}
export function Countdown({ to }) {
    const [left, setLeft] = useState(Math.max(0, new Date(to) - Date.now()));
    useEffect(() => { const t = setInterval(() => setLeft(Math.max(0, new Date(to) - Date.now())), 1000); return () => clearInterval(t); }, [to]);
    const s = Math.floor(left / 1000);
    const parts = [[Math.floor(s / 86400), 'Days'], [Math.floor((s % 86400) / 3600), 'Hrs'], [Math.floor((s % 3600) / 60), 'Min'], [s % 60, 'Sec']];
    return <div className="flex gap-sm">{parts.map(([v, l]) => <div className="count-chip" key={l}>{String(v).padStart(2, '0')}<small>{l}</small></div>)}</div>;
}
export function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const fmtDateTime = (d) => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
