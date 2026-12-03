import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { trackAPI } from '../services/api';
import { StatusBadge, Spinner, fmtDateTime, fmtDate, money } from '../components/ui';
const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'];
const LABEL = { pending: 'Order Placed', confirmed: 'Confirmed', processing: 'Packing', shipped: 'Shipped', out_for_delivery: 'Out for Delivery', delivered: 'Delivered' };
export default function TrackPage() {
    const [params] = useSearchParams();
    const [id, setId] = useState(params.get('id') || '');
    const [phone, setPhone] = useState(params.get('phone') || '');
    const [order, setOrder] = useState(null);
    const [err, setErr] = useState('');
    const [loading, setLoading] = useState(false);
    const search = async (e) => {
        if (e) e.preventDefault();
        setErr(''); setOrder(null); setLoading(true);
        try { const r = await trackAPI.track(id, phone); setOrder(r.data.order); }
        catch (e2) { setErr(e2.response?.data?.error || 'Not found'); }
        setLoading(false);
    };
    useEffect(() => { if (params.get('id') && params.get('phone')) search(); }, []);
    const idx = order ? STEPS.indexOf(order.status) : -1;
    return (
        <div className="section"><div className="container" style={{ maxWidth: 640 }}>
            <div className="text-center" style={{ marginBottom: 24 }}><div style={{ fontSize: 44 }}>📍</div><h1 style={{ fontSize: 30 }}>Track Your Order</h1><p className="muted">Enter your order ID and the phone number used on the order.</p></div>
            <form className="card" style={{ padding: 22 }} onSubmit={search}>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <div className="field"><label className="label">Order ID</label><input className="input" value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. 1024" /></div>
                    <div className="field"><label className="label">Phone</label><input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile" /></div>
                </div>
                <button className="btn btn-primary btn-block" disabled={loading}>{loading ? 'Tracking…' : 'Track Order →'}</button>
                {err && <div className="err text-center" style={{ marginTop: 10 }}>{err}</div>}
            </form>
            {loading && <Spinner />}
            {order && <div className="card" style={{ padding: 24, marginTop: 20 }}>
                <div className="flex between center wrap gap" style={{ marginBottom: 16 }}><div><b style={{ fontSize: 18 }}>Order #{order.id}</b><div className="muted" style={{ fontSize: 13 }}>{fmtDate(order.created_at)} · {order.city}</div></div><StatusBadge status={order.status} /></div>
                {order.status !== 'cancelled' ? <div className="timeline">
                    {STEPS.map((s, i) => { const ev = order.events?.find((e) => e.status === s); return <div key={s} className={'tl-item' + (i <= idx ? ' done' : '')}><div className="tl-title">{LABEL[s]}</div><div className="tl-time">{ev ? fmtDateTime(ev.created_at) + (ev.note ? ' · ' + ev.note : '') : (i <= idx ? '' : 'Pending')}</div></div>; })}
                </div> : <div className="card" style={{ padding: 14, background: '#FEE2E2' }}>✖️ This order was cancelled.</div>}
                {(order.delivery_partner || order.tracking_number || order.agent_name) && <div className="card" style={{ padding: 14, background: 'var(--band)', marginTop: 12, fontSize: 14 }}>
                    {order.delivery_partner && <div>🚚 {order.delivery_partner}</div>}{order.tracking_number && <div>🔖 {order.tracking_number}</div>}{order.agent_name && <div>🧑 {order.agent_name}</div>}{order.estimated_delivery && <div>📅 Expected {fmtDate(order.estimated_delivery)}</div>}
                </div>}
                <div className="flex between" style={{ marginTop: 14, fontWeight: 800 }}><span>Total</span><span className="price">{money(order.total)}</span></div>
            </div>}
        </div></div>
    );
}
