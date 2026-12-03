import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ordersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, Spinner, Empty, money, fmtDate } from '../components/ui';
export default function OrdersPage() {
    const { user } = useAuth();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('');
    useEffect(() => { if (!user) return; setLoading(true); ordersAPI.getAll({ status: filter || undefined, limit: 50 }).then((r) => { setOrders(r.data.orders || []); setLoading(false); }).catch(() => setLoading(false)); }, [user, filter]);
    if (!user) return <div className="container section"><Empty icon="🔒" title="Please login" /><div className="text-center"><Link to="/login" className="btn btn-primary">Login</Link></div></div>;
    return (
        <div className="section"><div className="container">
            <div className="flex between center wrap gap" style={{ marginBottom: 20 }}>
                <h1 style={{ fontSize: 30 }}>My Orders</h1>
                <select className="select" style={{ width: 200 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
                    <option value="">All statuses</option><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="processing">Packing</option><option value="shipped">Shipped</option><option value="out_for_delivery">Out for Delivery</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option>
                </select>
            </div>
            {loading ? <Spinner /> : orders.length === 0 ? <Empty icon="📦" title="No orders yet" sub="Your orders will appear here." /> :
                <div className="col gap">
                    {orders.map((o) => (
                        <Link to={`/orders/${o.id}`} key={o.id} className="card" style={{ padding: 18, display: 'block' }}>
                            <div className="flex between center wrap gap">
                                <div><b style={{ fontSize: 17 }}>Order #{o.id}</b><div className="muted" style={{ fontSize: 13 }}>{fmtDate(o.created_at)} · {o.items?.length || 0} item(s)</div></div>
                                <StatusBadge status={o.status} />
                                <div className="price">{money(o.total)}</div>
                                <span className="btn btn-ghost btn-sm">View →</span>
                            </div>
                        </Link>
                    ))}
                </div>}
        </div></div>
    );
}
