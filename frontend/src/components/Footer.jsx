import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { publicAPI } from '../services/api';
export default function Footer() {
    const [s, setS] = useState({});
    useEffect(() => { publicAPI.getSettings().then((r) => setS(r.data.settings || {})).catch(() => {}); }, []);
    return (
        <footer className="footer"><div className="container">
            <div className="footer-grid">
                <div>
                    <div className="logo" style={{ color: '#fff', marginBottom: 12 }}><span className="mark">🌾</span>Axom<b style={{ color: 'var(--sun)' }}>Dana</b></div>
                    <p style={{ color: '#C9B49C', fontSize: 14 }}>Premium animal nutrition, farm-direct from Guwahati, Assam. Healthy animals, happy farmers.</p>
                    <p style={{ color: '#C9B49C', fontSize: 13 }}>📍 {s.store_address || 'Beharbari, Guwahati, Assam'}</p>
                </div>
                <div><h4>Shop</h4><Link to="/shop">All Products</Link><Link to="/shop?category=Poultry Feed">Poultry Feed</Link><Link to="/shop?category=Cattle Feed">Cattle Feed</Link><Link to="/wishlist">Wishlist</Link></div>
                <div><h4>Help</h4><Link to="/track">Track Order</Link><Link to="/orders">My Orders</Link><Link to="/account">My Account</Link><a href={`https://wa.me/${s.support_whatsapp || '919864000000'}`} target="_blank" rel="noreferrer">WhatsApp Support</a></div>
                <div>
                    <h4>Stay in the loop</h4>
                    <p style={{ color: '#C9B49C', fontSize: 14 }}>Feed tips & offers, straight to your inbox.</p>
                    <form className="newsletter" onSubmit={(e) => { e.preventDefault(); alert('Thanks for subscribing!'); }}>
                        <input type="email" placeholder="Your email" required /><button className="btn btn-primary btn-sm" type="submit">Join</button>
                    </form>
                    <div className="flex gap" style={{ marginTop: 14, fontSize: 20 }}>
                        {s.facebook_url && <a href={s.facebook_url} target="_blank" rel="noreferrer">📘</a>}
                        {s.instagram_url && <a href={s.instagram_url} target="_blank" rel="noreferrer">📸</a>}
                        {s.youtube_url && <a href={s.youtube_url} target="_blank" rel="noreferrer">▶️</a>}
                    </div>
                </div>
            </div>
            <div className="footer-bottom">© {new Date().getFullYear()} Axom Dana LLC · Beharbari, Guwahati, Assam, India · All rights reserved.</div>
        </div></footer>
    );
}
