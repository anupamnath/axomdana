import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productsAPI, reviewsAPI } from '../services/api';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../components/Toast';
import ProductCard from '../components/ProductCard';
import { Price, Rating, QtyPicker, Spinner, money, priceOf, mrpOf, fmtDate } from '../components/ui';
export default function ProductPage() {
    const { slug } = useParams();
    const nav = useNavigate();
    const { addToCart } = useCart();
    const { isInWishlist, toggle } = useWishlist();
    const toast = useToast();
    const [product, setProduct] = useState(null);
    const [related, setRelated] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [qty, setQty] = useState(1);
    const [tab, setTab] = useState('desc');
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        setLoading(true); setQty(1);
        productsAPI.getBySlug(slug).then((r) => {
            const p = r.data.product; setProduct(p); setLoading(false);
            productsAPI.getAll({ category: p.category, limit: 5 }).then((rr) => setRelated((rr.data.products || []).filter((x) => x.id !== p.id).slice(0, 4))).catch(() => {});
            reviewsAPI.getByProduct(p.id, { limit: 10 }).then((rr) => setReviews(rr.data.reviews || [])).catch(() => {});
        }).catch(() => setLoading(false));
    }, [slug]);
    if (loading) return <Spinner />;
    if (!product) return <div className="container section"><Empty title="Product not found" /></div>;
    const off = mrpOf(product) > priceOf(product) ? Math.round((1 - priceOf(product) / mrpOf(product)) * 100) : 0;
    const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    const add = async () => { try { await addToCart(product.id, qty); toast.success('Added to cart'); } catch (e) { toast.error(e.response?.data?.error || 'Please login first'); } };
    const buy = () => { nav('/checkout', { state: { buyNow: { product_id: product.id, quantity: qty, product } } }); };
    const wish = isInWishlist(product.id);
    return (
        <div className="section"><div className="container">
            <div className="muted" style={{ fontSize: 13, marginBottom: 16 }}><Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / <Link to={`/shop?category=${encodeURIComponent(product.category)}`}>{product.category}</Link> / {product.name}</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 36 }} className="product-grid">
                <div className="card" style={{ position: 'relative', overflow: 'hidden', padding: 16 }}>
                    {off > 0 && <span className="badge badge-sale">-{off}%</span>}
                    <img src={product.image_url} alt={product.name} style={{ width: '100%', borderRadius: 14, aspectRatio: 1, objectFit: 'cover' }} />
                </div>
                <div>
                    <span className="pill">{product.category}</span>
                    <h1 style={{ fontSize: 32, margin: '10px 0' }}>{product.name}</h1>
                    <div className="flex center gap" style={{ marginBottom: 12 }}><Rating value={avg} count={reviews.length} /><span className="muted" style={{ fontSize: 13 }}>{product.stock > 0 ? `✅ In stock (${product.stock})` : '❌ Out of stock'}</span></div>
                    <div style={{ margin: '14px 0' }}><Price product={product} big />{off > 0 && <span className="pill" style={{ marginLeft: 10, background: 'var(--green)', color: '#fff' }}>Save {off}%</span>}</div>
                    <p className="muted">{product.description}</p>
                    <div className="flex center gap" style={{ margin: '20px 0' }}>
                        <QtyPicker value={qty} onChange={setQty} max={product.stock || 99} />
                        <button className="btn btn-primary" onClick={add} disabled={product.stock === 0}>🛒 Add to Cart</button>
                        <button className="btn btn-green" onClick={buy} disabled={product.stock === 0}>⚡ Buy Now</button>
                        <button className="icon-btn" onClick={async () => { const r = await toggle(product.id); if (r === null) toast.error('Login first'); }} style={wish ? { color: 'var(--red)' } : null}>{wish ? '♥' : '♡'}</button>
                    </div>
                    <div className="card" style={{ padding: 16, background: 'var(--band)' }}>
                        <div className="flex gap wrap" style={{ fontSize: 13, fontWeight: 700 }}>
                            <span>🚚 Fast NE delivery</span><span>🌿 Quality checked</span><span>↩️ 48-hr replacement</span>
                        </div>
                    </div>
                </div>
            </div>
            {/* tabs */}
            <div style={{ marginTop: 40 }}>
                <div className="flex gap" style={{ borderBottom: '2px solid var(--line)', marginBottom: 20 }}>
                    {[['desc', 'Description'], ['reviews', `Reviews (${reviews.length})`], ['delivery', 'Delivery & Returns']].map(([k, l]) => (
                        <button key={k} onClick={() => setTab(k)} className="nav-link" style={tab === k ? { background: 'var(--peach)', color: 'var(--primary-dark)' } : null}>{l}</button>
                    ))}
                </div>
                {tab === 'desc' && <p style={{ maxWidth: 800, lineHeight: 1.8 }}>{product.description}</p>}
                {tab === 'reviews' && (reviews.length === 0 ? <p className="muted">No reviews yet. Be the first to review after purchase!</p> :
                    <div className="col gap">{reviews.map((r) => (
                        <div className="card" key={r.id} style={{ padding: 16 }}>
                            <div className="flex between center"><b>{r.user_name || 'Customer'}</b><Rating value={r.rating} /></div>
                            {r.title && <div style={{ fontWeight: 800, marginTop: 6 }}>{r.title}</div>}
                            <p style={{ margin: '6px 0 0' }}>{r.body}</p>
                            <span className="muted" style={{ fontSize: 12 }}>{fmtDate(r.created_at)}</span>
                        </div>
                    ))}</div>)}
                {tab === 'delivery' && <div style={{ maxWidth: 800, lineHeight: 1.8 }}><p>🚚 We deliver across Assam and the Northeast. Orders are packed within 24 hours and dispatched with trusted delivery partners.</p><p>↩️ Damaged or incorrect items? Report within 48 hours of delivery for a free replacement.</p><p>📦 Minimum order quantity applies per category. Bulk/wholesale pricing is shown automatically.</p></div>}
            </div>
            {related.length > 0 && <div style={{ marginTop: 48 }}><h2 style={{ fontSize: 26, marginBottom: 20 }}>Related Products</h2><div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))' }}>{related.map((p) => <ProductCard key={p.id} p={p} />)}</div></div>}
        </div></div>
    );
}
