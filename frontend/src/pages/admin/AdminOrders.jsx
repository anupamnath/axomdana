import { useEffect, useState } from 'react';
import { adminAPI, adminProAPI } from '../../services/api';
import { useToast } from '../../components/Toast';
import { Modal, Spinner, StatusBadge, money, fmtDate, fmtDateTime, downloadBlob, Empty } from '../../components/ui';
const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'];
export default function AdminOrders() {
    const toast = useToast();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('');
    const [q, setQ] = useState('');
    const [sel, setSel] = useState(null);
    const [events, setEvents] = useState([]);
    const [note, setNote] = useState('');
    const [notify, setNotify] = useState(true);
    const [delivery, setDelivery] = useState({});
    const load = () => { setLoading(true); adminAPI.getOrders({ status: filter || undefined, limit: 100 }).then((r) => { setOrders(r.data.orders || []); setLoading(false); }).catch(() => setLoading(false)); };
    useEffect(load, [filter]);
    const open = async (o) => {
        setSel(o); setNote(''); setDelivery({ delivery_partner: o.delivery_partner || '', tracking_number: o.tracking_number || '', agent_name: o.agent_name || '', agent_phone: o.agent_phone || '', estimated_delivery: o.estimated_delivery ? o.estimated_delivery.slice(0, 10) : '', delivery_notes: o.delivery_notes || '' });
        try { const r = await adminProAPI.getOrderEvents(o.id); setEvents(r.data.events || []); } catch { setEvents([]); }
        try { const r = await adminAPI.getOrder(o.id); setSel(r.data.order); } catch {}
    };
    const setStatus = async (status) => {
        try { const r = await adminAPI.updateOrderStatus(sel.id, { status, note, notify }); setSel(r.data.order); toast.success(`Status → ${status}` + (r.data.email?.success ? ' · email sent' : '')); const ev = await adminProAPI.getOrderEvents(sel.id); setEvents(ev.data.events || []); load(); }
        catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
    };
    const saveDelivery = async (notifyCustomer) => {
        try { const r = await adminProAPI.updateDelivery(sel.id, { ...delivery, notify: notifyCustomer }); setSel(r.data.order); toast.success('Delivery updated' + (r.data.email?.success ? ' · customer notified' : '')); load(); }
        catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
    };
    const sendInvoice = async () => { try { const r = await adminProAPI.sendInvoice(sel.id); toast.success(r.data.message); } catch (e) { toast.error(e.response?.data?.error || 'Failed'); } };
    const sendConf = async () => { try { const r = await adminAPI.sendOrderConfirmation(sel.id); toast.success(r.data.message); } catch (e) { toast.error(e.response?.data?.error || 'Failed'); } };
    const dlInvoice = async () => { try { const r = await adminProAPI.downloadInvoice(sel.id); downloadBlob(r.data, `invoice-${sel.invoice_number || sel.id}.pdf`); } catch { toast.error('Failed'); } };
    const remarks = async () => { try { await adminAPI.updateOrderRemarks(sel.id, sel.remarks || ''); toast.success('Remarks saved'); } catch { toast.error('Failed'); } };
    const list = orders.filter((o) => !q || String(o.id).includes(q) || (o.user_name || '').toLowerCase().includes(q.toLowerCase()));
    const next = sel ? FLOW[FLOW.indexOf(sel.status) + 1] : null;
    return (
        <div>
            <div className="admin-head"><h1>🧾 Orders</h1>
                <div className="flex gap-sm"><input className="input" style={{ width: 200 }} placeholder="Search id / customer" value={q} onChange={(e) => setQ(e.target.value)} />
                    <select className="select" style={{ width: 180 }} value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All statuses</option>{[...FLOW, 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            {loading ? <Spinner /> : list.length === 0 ? <Empty title="No orders" /> :
                <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
                    <table className="table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th>Date</th><th></th></tr></thead>
                        <tbody>{list.map((o) => <tr key={o.id}><td style={{ fontWeight: 800 }}>#{o.id}</td><td>{o.user_name}<div className="muted" style={{ fontSize: 12 }}>{o.user_email}</div></td><td>{money(o.total)}</td><td><span className={`status status-${o.payment_status === 'paid' ? 'delivered' : 'pending'}`}>{o.payment_status || 'pending'}</span></td><td><StatusBadge status={o.status} /></td><td className="muted">{fmtDate(o.created_at)}</td><td><button className="btn btn-ghost btn-sm" onClick={() => open(o)}>Manage</button></td></tr>)}</tbody>
                    </table>
                </div>}
            <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `Order #${sel.id} · ${sel.user_name}` : ''} wide>
                {sel && <div>
                    <div className="flex between center wrap gap" style={{ marginBottom: 14 }}>
                        <StatusBadge status={sel.status} />
                        <span className="muted">{sel.invoice_number} · {fmtDate(sel.created_at)}</span>
                        <span className="price">{money(sel.total)}</span>
                    </div>
                    <div className="card" style={{ padding: 12, background: 'var(--band)', fontSize: 13, marginBottom: 14 }}>📍 {sel.shipping_address} · 📞 {sel.phone} · ✉️ {sel.user_email}</div>
                    <table className="table" style={{ marginBottom: 16 }}><tbody>{sel.items?.map((it) => <tr key={it.id}><td>{it.name}</td><td className="muted">{money(it.price)} × {it.quantity}</td><td style={{ fontWeight: 800 }}>{money(it.price * it.quantity)}</td></tr>)}</tbody></table>
                    {/* status pipeline */}
                    <h4 style={{ marginBottom: 8 }}>Update Status</h4>
                    <div className="flex wrap gap-sm" style={{ marginBottom: 10 }}>
                        {FLOW.map((s) => <button key={s} className={'chip' + (sel.status === s ? ' on' : '')} onClick={() => setStatus(s)}>{s}</button>)}
                        <button className="chip" style={{ background: '#FEE2E2', color: 'var(--red)' }} onClick={() => setStatus('cancelled')}>cancelled</button>
                    </div>
                    {next && <button className="btn btn-primary btn-sm" style={{ marginBottom: 10 }} onClick={() => setStatus(next)}>Advance → {next}</button>}
                    <div className="flex gap-sm center" style={{ marginBottom: 16 }}>
                        <input className="input" placeholder="Note (optional, shown to customer)" value={note} onChange={(e) => setNote(e.target.value)} />
                        <label className="chip"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Email customer</label>
                    </div>
                    {/* delivery */}
                    <h4 style={{ marginBottom: 8 }}>🚚 Delivery Details</h4>
                    <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                        <div className="field"><label className="label">Partner</label><input className="input" value={delivery.delivery_partner} onChange={(e) => setDelivery({ ...delivery, delivery_partner: e.target.value })} placeholder="Delhivery / Local" /></div>
                        <div className="field"><label className="label">Tracking #</label><input className="input" value={delivery.tracking_number} onChange={(e) => setDelivery({ ...delivery, tracking_number: e.target.value })} /></div>
                        <div className="field"><label className="label">Agent Name</label><input className="input" value={delivery.agent_name} onChange={(e) => setDelivery({ ...delivery, agent_name: e.target.value })} /></div>
                        <div className="field"><label className="label">Agent Phone</label><input className="input" value={delivery.agent_phone} onChange={(e) => setDelivery({ ...delivery, agent_phone: e.target.value })} /></div>
                        <div className="field"><label className="label">Expected Delivery</label><input className="input" type="date" value={delivery.estimated_delivery} onChange={(e) => setDelivery({ ...delivery, estimated_delivery: e.target.value })} /></div>
                    </div>
                    <div className="flex gap-sm" style={{ marginBottom: 16 }}><button className="btn btn-ghost btn-sm" onClick={() => saveDelivery(false)}>Save</button><button className="btn btn-green btn-sm" onClick={() => saveDelivery(true)}>Save & Notify Customer</button></div>
                    {/* actions */}
                    <div className="flex wrap gap-sm" style={{ marginBottom: 16 }}>
                        <button className="btn btn-outline btn-sm" onClick={sendConf}>📧 Send Confirmation</button>
                        <button className="btn btn-outline btn-sm" onClick={sendInvoice}>📄 Email Invoice</button>
                        <button className="btn btn-outline btn-sm" onClick={dlInvoice}>⬇️ Download Invoice</button>
                    </div>
                    {/* events */}
                    {events.length > 0 && <><h4 style={{ marginBottom: 8 }}>History</h4><div className="timeline">{events.map((ev) => <div key={ev.id} className="tl-item done"><div className="tl-title">{ev.status} <span className="muted" style={{ fontWeight: 400 }}>· {ev.actor}</span></div><div className="tl-time">{fmtDateTime(ev.created_at)}{ev.note ? ' · ' + ev.note : ''}</div></div>)}</div></>}
                </div>}
            </Modal>
        </div>
    );
}
