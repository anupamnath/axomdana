import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI, adminProAPI } from '../../services/api';
import { useToast } from '../../components/Toast';
import { Spinner, StatusBadge, money, fmtDate } from '../../components/ui';
export default function AdminDashboard() {
    const toast = useToast();
    const [data, setData] = useState(null);
    const [an, setAn] = useState(null);
    useEffect(() => {
        adminAPI.getDashboard().then((r) => setData(r.data)).catch(() => {});
        adminProAPI.analytics().then((r) => setAn(r.data)).catch(() => {});
    }, []);
    const alertLow = async () => { try { const r = await adminProAPI.lowStockAlert(); toast.success(r.data.message); } catch (e) { toast.error(e.response?.data?.error || 'Failed'); } };
    if (!data) return <Spinner />;
    const s = data.stats;
    const maxRev = an?.daily?.length ? Math.max(...an.daily.map((d) => d.revenue), 1) : 1;
    return (
        <div>
            <div className="admin-head"><h1>📊 Dashboard</h1><span className="muted">Welcome back, {useAuthName()}</span></div>
            <div className="stat-grid">
                <div className="stat-card"><div className="v">{money(s.totalRevenue)}</div><div className="l">💰 Total Revenue</div></div>
                <div className="stat-card"><div className="v">{s.totalOrders}</div><div className="l">🧾 Orders</div></div>
                <div className="stat-card"><div className="v">{s.totalUsers}</div><div className="l">👥 Customers</div></div>
                <div className="stat-card"><div className="v">{s.totalProducts}</div><div className="l">📦 Products</div></div>
            </div>
            <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
                <div className="stat-card"><div className="v" style={{ color: 'var(--amber)' }}>{s.pendingPayments}</div><div className="l">⏳ Pending Payments</div></div>
                <div className="stat-card"><div className="v" style={{ color: 'var(--red)' }}>{s.lowStockCount}</div><div className="l">⚠️ Low Stock</div></div>
                <div className="stat-card"><div className="v" style={{ color: 'var(--violet)' }}>{s.pendingReviews}</div><div className="l">⭐ Reviews to Moderate</div></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20 }} className="cart-grid">
                <div className="card" style={{ padding: 22 }}>
                    <h3 style={{ marginBottom: 16 }}>Revenue — last 30 days</h3>
                    {an?.daily?.length ? <div className="flex" style={{ alignItems: 'flex-end', gap: 4, height: 160 }}>
                        {an.daily.map((d) => <div key={d.day} title={`${d.day}: ${money(d.revenue)}`} style={{ flex: 1, background: 'var(--primary)', borderRadius: '4px 4px 0 0', height: `${Math.max(4, (d.revenue / maxRev) * 100)}%`, minWidth: 6 }} />)}
                    </div> : <p className="muted">No sales yet.</p>}
                    {an?.pipeline && <div className="flex wrap gap-sm" style={{ marginTop: 18 }}>
                        {Object.entries(an.pipeline).map(([k, v]) => <span key={k} className={`status status-${k}`}>{k}: {v}</span>)}
                    </div>}
                </div>
                <div className="card" style={{ padding: 22 }}>
                    <div className="flex between center"><h3>⚠️ Low Stock</h3><button className="btn btn-ghost btn-sm" onClick={alertLow}>Email Alert</button></div>
                    {data.lowStockProducts.length === 0 ? <p className="muted" style={{ marginTop: 12 }}>All stocked up 🎉</p> :
                        <div className="col gap-sm" style={{ marginTop: 12 }}>{data.lowStockProducts.map((p) => <div key={p.id} className="flex between"><span style={{ fontSize: 14 }}>{p.name}</span><b style={{ color: p.stock === 0 ? 'var(--red)' : 'var(--amber)' }}>{p.stock}</b></div>)}</div>}
                </div>
            </div>
            <div className="card" style={{ padding: 8, marginTop: 20 }}>
                <div className="flex between center" style={{ padding: '12px 14px' }}><h3>Recent Orders</h3><Link to="/admin/orders" className="btn btn-ghost btn-sm">View All</Link></div>
                <table className="table"><thead><tr><th>Order</th><th>Customer</th><th>Status</th><th>Total</th><th>Date</th></tr></thead>
                    <tbody>{data.recentOrders.map((o) => <tr key={o.id}><td><Link to="/admin/orders" style={{ fontWeight: 800 }}>#{o.id}</Link></td><td>{o.user_name}</td><td><StatusBadge status={o.status} /></td><td>{money(o.total)}</td><td className="muted">{fmtDate(o.created_at)}</td></tr>)}</tbody>
                </table>
            </div>
            {an?.topProducts?.length > 0 && <div className="card" style={{ padding: 22, marginTop: 20 }}>
                <h3 style={{ marginBottom: 14 }}>🏆 Top Products</h3>
                <div className="col gap-sm">{an.topProducts.map((p) => <div key={p.id} className="flex between center"><span className="flex center gap"><img src={p.image_url} alt="" style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover' }} />{p.name}</span><span><b>{p.qty}</b> sold · {money(p.revenue)}</span></div>)}</div>
            </div>}
        </div>
    );
}
function useAuthName() { try { return JSON.parse(localStorage.getItem('user'))?.name || 'Admin'; } catch { return 'Admin'; } }
