import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { productsAPI, publicAPI } from '../services/api';
import CartDrawer from './CartDrawer';
export default function Navbar() {
    const { user, logout } = useAuth();
    const { cartCount } = useCart();
    const { items } = useWishlist();
    const nav = useNavigate();
    const [cats, setCats] = useState([]);
    const [settings, setSettings] = useState({});
    const [cartOpen, setCartOpen] = useState(false);
    const [q, setQ] = useState('');
    const [menu, setMenu] = useState(false);
    useEffect(() => {
        productsAPI.getCategories().then((r) => setCats((r.data.categories || []).map((c) => typeof c === 'string' ? { name: c } : c))).catch(() => {});
        publicAPI.getSettings().then((r) => setSettings(r.data.settings || {})).catch(() => {});
    }, []);
    const search = (e) => { e.preventDefault(); nav(`/shop?q=${encodeURIComponent(q)}`); };
    return (
        <>
            {settings.announcement && <div className="announce">{settings.announcement}</div>}
            <div className="topbar"><div className="container">
                <span>📞 {settings.store_phone || '+91 98640 00000'} {settings.store_hours ? '· ' + settings.store_hours : ''}</span>
                <span className="flex gap">
                    <Link to="/track">📍 Track Order</Link>
                    {user ? <Link to="/account">👤 {user.name?.split(' ')[0]}</Link> : <Link to="/login">Login / Register</Link>}
                    {user?.is_admin && <Link to="/admin" style={{ color: 'var(--primary-dark)', fontWeight: 800 }}>Admin</Link>}
                </span>
            </div></div>
            <header className="header"><div className="container">
                <button className="icon-btn" style={{ display: 'none' }} onClick={() => setMenu(!menu)}>☰</button>
                <Link to="/" className="logo"><span className="mark">🌾</span>Axom<b>Dana</b></Link>
                <form className="search-box" onSubmit={search}>
                    <input placeholder="Search feed, e.g. poultry, cattle…" value={q} onChange={(e) => setQ(e.target.value)} />
                    <button type="submit">Search</button>
                </form>
                <div className="flex gap-sm center" style={{ marginLeft: 'auto' }}>
                    <Link to="/wishlist" className="icon-btn" title="Wishlist">♡{items.length > 0 && <span className="dot">{items.length}</span>}</Link>
                    <Link to={user ? '/account' : '/login'} className="icon-btn" title="Account">👤</Link>
                    <button className="icon-btn" title="Cart" onClick={() => setCartOpen(true)}>🛒{cartCount > 0 && <span className="dot">{cartCount}</span>}</button>
                </div>
            </div></header>
            <nav className="nav"><div className="container">
                <NavLink to="/" className={({ isActive }) => 'nav-link' + (isActive ? ' on' : '')} end>Home</NavLink>
                <NavLink to="/shop" className={({ isActive }) => 'nav-link' + (isActive ? ' on' : '')}>Shop All</NavLink>
                {cats.slice(0, 7).map((c) => (
                    <Link key={c.id || c.name} to={`/shop?category=${encodeURIComponent(c.name)}`} className="nav-link">{c.name}</Link>
                ))}
                <NavLink to="/track" className={({ isActive }) => 'nav-link' + (isActive ? ' on' : '')}>Track Order</NavLink>
            </div></nav>
            <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
        </>
    );
}
