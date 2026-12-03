import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ordersAPI } from '../services/api';
import { useToast } from '../components/Toast';
import { StatusBadge, Spinner, Empty, money, fmtDate, fmtDateTime, downloadBlob } from '../components/ui';
const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'];
const LABEL = { pending: 'Order Placed', confirmed: 'Confirmed', processing: 'Packing', shipped: 'Shipped', out_for_delivery: 'Out for Delivery', delivered: 'Delivered' };
export default function OrderDetailPage() {
    const { id } = useParams();
    const toast = useToast();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const load = () => { ordersAPI.getById(id).then((r) => { setOrder(r.data.order); setLoading(false); }).catch(() => setLoading(false)); };
    useEffect(load, [id]);
    const invoice = async () => { try { const r = await ordersAPI.getInvoice(id); downloadBlob(r.data, `invoice-${order.invoice_number || id}.pdf`); } catch { toast.error('Could not download invoice'); } };
    const cancel = async () => { if (!confirm('Cancel this order?')) return; try { const r = await ordersAPI.cancel(id, 'Cancelled by customer'); setOrder(r.data.order); toast.success('Order cancelled'); } catch (e) { toast.error(e.response?.data?.error || 'Cannot cancel'); } };
    if (loading) return <Spinner />;
    if (!order) return <div className="container section"><Empty title="Order not found" /></div>;
    const idx = STEPS.indexOf(order.status);
    const events = order.events || [];
    return (
        <div className="section"><div className="container">
            <Link to="/orders" className="muted" style={{ fontSize: 13 }}>← Back to orders</Link>
            <div className="flex between center wrap gap" style={{ margin: '12px 0 24px' }}>
                <div><h1 style={{ fontSize: 28 }}>Order #{order.id}</h1><span className="muted">{fmtDate(order.created_at)} · {order.invoice_number}</span></div>
                <StatusBadge status={order.status} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 24 }} className="cart-grid">
                <div>
                    {/* tracking timeline */}
                    {order.status !== 'cancelled' && <div className="card" style={{ padding: 22, marginBottom: 16 }}>
                        <h3 style={{ marginBottom: 16 }}>📍 Delivery Tracking</h3>
                        <div className="timeline">
                            {STEPS.map((s, i) => {
                                const ev = events.find((e) => e.status === s);
                                return <div key={s} className={'tl-item' + (i <= idx ? ' done' : '')}><div className="tl-title">{LABEL[s]}</div>{ev ? <div className="tl-time">{fmtDateTime(ev.created_at)}{ev.note ? ' · ' + ev.note : ''}</div> : <div className="tl-time">{i <= idx ? '' : 'Pending'}</div>}</div>;
                            })}
                        </div>
                        {(order.delivery_partner || order.tracking_number || order.agent_name) && <div className="card" style={{ padding: 14, background: 'var(--band)', marginTop: 12, fontSize: 14 }}>
                            {order.delivery_partner && <div>🚚 Partner: <b>{order.delivery_partner}</b></div>}
                            {order.tracking_number && <div>🔖 Tracking #: <b>{order.tracking_number}</b></div>}
                            {order.agent_name && <div>🧑 Agent: <b>{order.agent_name}</b> {order.agent_phone && `· ${order.agent_phone}`}</div>}
                            {order.estimated_delivery && <div>📅 Expected: <b>{fmtDate(order.estimated_delivery)}</b></div>}
                        </div>}
                    </div>}
                    {order.status === 'cancelled' && <div className="card" style={{ padding: 18, background: '#FEE2E2', marginBottom: 16 }}>✖️ Cancelled {order.cancel_reason && `· ${order.cancel_reason}`}</div>}
                    {/* items */}
                    <div className="card" style={{ padding: 8 }}>
                        <table className="table"><tbody>
                            {order.items?.map((it) => (
                                <tr key={it.id}><td><div className="flex gap center"><img src={it.image_url} alt={it.name} style={{ width: 50, height: 50, borderRadius: 8, objectFit: 'cover' }} /><b>{it.name}</b></div></td><td className="muted">{money(it.price)} × {it.quantity}</td><td style={{ fontWeight: 800 }}>{money(it.price * it.quantity)}</td></tr>
                            ))}
                        </tbody></table>
                    </div>
                </div>
                <div>
                    <div className="card" style={{ padding: 22, marginBottom: 16 }}>
                        <h3 style={{ marginBottom: 14 }}>Summary</h3>
                        <div className="flex between" style={{ marginBottom: 6 }}><span className="muted">Subtotal</span><b>{money(order.subtotal ?? order.total)}</b></div>
                        {parseFloat(order.discount) > 0 && <div className="flex between" style={{ marginBottom: 6, color: 'var(--green)' }}><span>Discount {order.coupon_code && `(${order.coupon_code})`}</span><b>− {money(order.discount)}</b></div>}
                        {parseFloat(order.shipping_fee) > 0 && <div className="flex between" style={{ marginBottom: 6 }}><span className="muted">Delivery</span><b>{money(order.shipping_fee)}</b></div>}
                        <div className="divider" />
                        <div className="flex between" style={{ fontSize: 18, fontWeight: 800 }}><span>Total</span><span className="price">{money(order.total)}</span></div>
                        <div className="divider" />
                        <div className="muted" style={{ fontSize: 13 }}>Payment: <b>{(order.payment_method || 'UPI').toUpperCase()}</b> · <span className={`status status-${order.payment_status === 'paid' ? 'delivered' : 'pending'}`}>{order.payment_status}</span></div>
                        <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>📍 {order.shipping_address}</div>
                    </div>
                    <button className="btn btn-primary btn-block" onClick={invoice}>📄 Download Invoice</button>
                    {['pending', 'confirmed', 'processing'].includes(order.status) && <button className="btn btn-danger btn-block btn-sm" style={{ marginTop: 8 }} onClick={cancel}>Cancel Order</button>}
                </div>
            </div>
        </div></div>
    );
}
