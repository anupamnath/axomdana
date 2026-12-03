import { useEffect, useState } from 'react';
import { adminProAPI, adminAPI } from '../../services/api';
import { useToast } from '../../components/Toast';
import { Spinner, Modal, money, fmtDate, Empty } from '../../components/ui';
const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'];
const LABEL = { pending: 'Placed', confirmed: 'Confirmed', processing: 'Packing', shipped: 'Shipped', out_for_delivery: 'Out for Delivery', delivered: 'Delivered' };
export default function AdminDeliveries() {
    const toast = useToast();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sel, setSel] = useState(null);
    const [d, setD] = useState({});
    const load = () => { setLoading(true); adminProAPI.getDeliveries().then((r) => { setItems(r.data.deliveries || []); setLoading(false); }).catch(() => setLoading(false)); };
    useEffect(load, []);
    const advance = async (o) => {
        const next = FLOW[FLOW.indexOf(o.status) + 1]; if (!next) return;
        try { await adminAPI.updateOrderStatus(o.id, { status: next, notify: true }); toast.success(`#${o.id} → ${next}`); load(); }
        catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
    };
    const open = (o) => { setSel(o); setD({ delivery_partner: o.delivery_partner || '', tracking_number: o.tracking_number || '', agent_name: o.agent_name || '', agent_phone: o.agent_phone || '', estimated_delivery: o.estimated_delivery ? o.estimated_delivery.slice(0, 10) : '' }); };
    const save = async (notify) => { try { await adminProAPI.updateDelivery(sel.id, { ...d, notify }); toast.success('Saved' + (notify ? ' · notified' : '')); setSel(null); load(); } catch (e) { toast.error(e.response?.data?.error || 'Failed'); } };
    const city = (a) => (a || '').split(',').slice(-2).join(',').trim();
    if (loading) return <Spinner />;
    return (
        <div>
            <div className="admin-head"><h1>🚚 Delivery Board</h1><span className="muted">{items.length} active orders</span></div>
            {items.length === 0 ? <Empty icon="🚚" title="No active deliveries" /> :
                <div className="kanban">
                    {FLOW.map((s) => (
                        <div className="pipe-col" key={s}>
                            <h4>{LABEL[s]} ({items.filter((o) => o.status === s).length})</h4>
                            {items.filter((o) => o.status === s).map((o) => (
                                <div className="pipe-card" key={o.id} onClick={() => open(o)}>
                                    <div className="flex between"><b>#{o.id}</b><span className="muted">{money(o.total)}</span></div>
                                    <div style={{ fontSize: 12 }}>{o.user_name}</div>
                                    <div className="muted" style={{ fontSize: 11 }}>📍 {city(o.shipping_address)} · {o.bag_count || 0} bags</div>
                                    {o.estimated_delivery && <div style={{ fontSize: 11, color: 'var(--primary-dark)' }}>📅 {fmtDate(o.estimated_delivery)}</div>}
                                    {FLOW.indexOf(o.status) < FLOW.length - 1 && <button className="btn btn-ghost btn-sm" style={{ marginTop: 6, width: '100%' }} onClick={(e) => { e.stopPropagation(); advance(o); }}>Advance →</button>}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>}
            <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `Delivery · Order #${sel.id}` : ''}>
                {sel && <div>
                    <div className="card" style={{ padding: 12, background: 'var(--band)', fontSize: 13, marginBottom: 14 }}>📍 {sel.shipping_address}<br />📞 {sel.phone} · {sel.user_name}</div>
                    <div className="field"><label className="label">Partner</label><input className="input" value={d.delivery_partner} onChange={(e) => setD({ ...d, delivery_partner: e.target.value })} /></div>
                    <div className="field"><label className="label">Tracking #</label><input className="input" value={d.tracking_number} onChange={(e) => setD({ ...d, tracking_number: e.target.value })} /></div>
                    <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                        <div className="field"><label className="label">Agent</label><input className="input" value={d.agent_name} onChange={(e) => setD({ ...d, agent_name: e.target.value })} /></div>
                        <div className="field"><label className="label">Agent Phone</label><input className="input" value={d.agent_phone} onChange={(e) => setD({ ...d, agent_phone: e.target.value })} /></div>
                    </div>
                    <div className="field"><label className="label">Expected Delivery</label><input className="input" type="date" value={d.estimated_delivery} onChange={(e) => setD({ ...d, estimated_delivery: e.target.value })} /></div>
                    <div className="flex gap-sm"><button className="btn btn-ghost btn-block" onClick={() => save(false)}>Save</button><button className="btn btn-green btn-block" onClick={() => save(true)}>Save & Notify</button></div>
                </div>}
            </Modal>
        </div>
    );
}
