import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
const LINKS = [
    ['', '📊', 'Dashboard'], ['orders', '🧾', 'Orders'], ['deliveries', '🚚', 'Deliveries'],
    ['products', '📦', 'Products'], ['categories', '🏷️', 'Categories'], ['customers', '👥', 'Customers'],
    ['invoices', '📄', 'Invoices'], ['coupons', '🎟️', 'Coupons'], ['notifications', '🔔', 'Notifications'],
    ['reviews', '⭐', 'Reviews'], ['settings', '⚙️', 'Settings'],
];
export default function AdminLayout() {
    const { user, logout } = useAuth();
    const nav = useNavigate();
    return (
        <div className="admin-shell">
            <aside className="admin-side">
                <div className="brand">🌾 Axom<span>Dana</span></div>
                {LINKS.map(([to, ic, label]) => (
                    <NavLink key={to} to={`/admin${to ? '/' + to : ''}`} end={to === ''} className={({ isActive }) => isActive ? 'on' : ''}>{ic} <span>{label}</span></NavLink>
                ))}
                <div style={{ borderTop: '1px solid #5a4632', margin: '14px 0' }} />
                <Link to="/">🏬 <span>View Store</span></Link>
                <a href="#" onClick={(e) => { e.preventDefault(); logout(); nav('/'); }}>🚪 <span>Logout</span></a>
            </aside>
            <main className="admin-main"><Outlet /></main>
        </div>
    );
}
