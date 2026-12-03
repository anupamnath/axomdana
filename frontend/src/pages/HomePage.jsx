import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { productsAPI, publicAPI, deliveryImagesAPI, couponsAPI } from '../services/api';
import ProductCard from '../components/ProductCard';
import { SectionHead, Countdown, Price, Spinner, money } from '../components/ui';

const CAT_EMOJI = { 'Poultry Feed': '🐔', 'Cattle Feed': '🐄', 'Goat & Sheep Feed': '🐐', 'Pig Feed': '🐖', 'Horse Feed': '🐎', 'Fish Feed': '🐟', 'Dog Food': '🐕', 'Cat Food': '🐈' };
const TIPS = [
    { icon: '🐔', title: 'Starter vs Grower: feeding chicks right', text: 'Chicks need 20-22% protein in weeks 0-6, then switch to grower. Here is the simple schedule.' },
    { icon: '🐄', title: 'Boost milk yield with bypass protein', text: 'High-yielding dairy cows respond well to bypass protein and balanced minerals.' },
    { icon: '🌿', title: 'Storing feed in Assam humidity', text: 'Keep bags off the floor, sealed and dry to prevent mould and nutrient loss.' },
];

export default function HomePage() {
    const [products, setProducts] = useState([]);
    const [cats, setCats] = useState([]);
    const [slides, setSlides] = useState([]);
    const [photos, setPhotos] = useState([]);
    const [coupons, setCoupons] = useState([]);
    const [slide, setSlide] = useState(0);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        Promise.all([
            productsAPI.getAll({ limit: 12 }).catch(() => ({ data: {} })),
            productsAPI.getCategories().catch(() => ({ data: {} })),
            publicAPI.getHeroSlides().catch(() => ({ data: {} })),
            deliveryImagesAPI.list({ limit: 8 }).catch(() => ({ data: {} })),
            couponsAPI.active().catch(() => ({ data: {} })),
        ]).then(([p, c, h, d, cp]) => {
            setProducts(p.data.products || []);
            setCats((c.data.categories || []).map((x) => typeof x === 'string' ? { name: x } : x));
            setSlides(h.data.slides || []);
            setPhotos(d.data.images || d.data.deliveryImages || []);
            setCoupons(cp.data.coupons || []);
            setLoading(false);
        });
    }, []);
    useEffect(() => { if (slides.length < 2) return; const t = setInterval(() => setSlide((s) => (s + 1) % slides.length), 5000); return () => clearInterval(t); }, [slides]);
    const deal = products.find((p) => p.is_featured) || products[0];
    const featured = products.filter((p) => p.is_featured).slice(0, 4);
    const hero = slides[slide];
    if (loading) return <Spinner />;
    return (
        <div>
            {/* HERO */}
            <section className="section" style={{ paddingBottom: 24 }}>
                <div className="container">
                    <div className="hero">
                        <div className="blob" style={{ width: 220, height: 220, background: 'var(--sun)', top: -40, right: '38%' }} />
                        <div className="blob" style={{ width: 140, height: 140, background: 'var(--primary)', bottom: -30, left: '30%', opacity: .25 }} />
                        {hero?.image_url && <img className="hero-img" src={hero.image_url} alt="" />}
                        <div className="hero-content">
                            <div className="eyebrow">🌾 Axom Dana · Farm Direct</div>
                            <h1>{hero?.title || 'Everything for your farm'}</h1>
                            <p>{hero?.subtitle || 'Premium, wholesome animal nutrition delivered across Assam. Healthy animals, better yields, fair prices.'}</p>
                            <div className="flex gap">
                                <Link to="/shop" className="btn btn-primary">Shop Now →</Link>
                                <Link to="/track" className="btn btn-outline">Track Order</Link>
                            </div>
                        </div>
                        {slides.length > 1 && <div className="hero-dots">{slides.map((_, i) => <button key={i} className={i === slide ? 'on' : ''} onClick={() => setSlide(i)} />)}</div>}
                    </div>
                </div>
            </section>

            {/* USP */}
            <section style={{ paddingBottom: 24 }}><div className="container"><div className="usp">
                <div className="item"><span className="ic">🚚</span><div><b>Fast Delivery</b><span>Across Assam & NE</span></div></div>
                <div className="item"><span className="ic">🌿</span><div><b>Farm Fresh</b><span>Quality-checked feed</span></div></div>
                <div className="item"><span className="ic">💰</span><div><b>Wholesale Prices</b><span>Direct from source</span></div></div>
                <div className="item"><span className="ic">📞</span><div><b>Expert Support</b><span>Feeding advice</span></div></div>
            </div></div></section>

            {/* CATEGORIES */}
            {cats.length > 0 && <section className="section"><div className="container">
                <SectionHead eyebrow="Browse" title="Shop by Category" sub="Find the right feed for every animal" />
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))' }}>
                    {cats.map((c) => (
                        <Link key={c.id || c.name} to={`/shop?category=${encodeURIComponent(c.name)}`} className="cat-card">
                            <span className="emoji">{CAT_EMOJI[c.name] || '🐾'}</span>
                            <span className="cname">{c.name}</span>
                            {c.moq > 1 && <span className="pill">Min {c.moq} bags</span>}
                        </Link>
                    ))}
                </div>
            </div></section>}

            {/* DEAL OF THE DAY */}
            {deal && <section className="section" style={{ paddingTop: 0 }}><div className="container">
                <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', overflow: 'hidden' }}>
                    <img src={deal.image_url} alt={deal.name} style={{ width: '100%', height: '100%', objectFit: 'cover', minHeight: 280 }} />
                    <div style={{ padding: 32 }}>
                        <span className="pill">🔥 Deal of the Day</span>
                        <h2 style={{ fontSize: 30, margin: '12px 0 6px' }}>{deal.name}</h2>
                        <p className="muted">{deal.description?.slice(0, 130)}…</p>
                        <div style={{ margin: '14px 0' }}><Price product={deal} big /></div>
                        <div className="muted" style={{ fontSize: 13, marginBottom: 8 }}>Hurry — offer ends in</div>
                        <Countdown to={new Date(Date.now() + 86400000)} />
                        <Link to={`/product/${deal.slug}`} className="btn btn-primary" style={{ marginTop: 18 }}>Grab the Deal →</Link>
                    </div>
                </div>
            </div></section>}

            {/* COUPON BANNER */}
            {coupons.length > 0 && <section style={{ paddingBottom: 24 }}><div className="container">
                <div className="card flex between center wrap gap" style={{ padding: '18px 26px', background: 'var(--green)', color: '#fff', border: 'none' }}>
                    <div style={{ fontWeight: 800, fontSize: 18 }}>🎟️ Use code <span style={{ background: '#fff', color: 'var(--green)', padding: '2px 12px', borderRadius: 8 }}>{coupons[0].code}</span> — {coupons[0].description}</div>
                    <Link to="/shop" className="btn" style={{ background: '#fff', color: 'var(--green)' }}>Shop & Save</Link>
                </div>
            </div></section>}

            {/* NEW ARRIVALS */}
            <section className="section" style={{ paddingTop: 12 }}><div className="container">
                <SectionHead eyebrow="Fresh Stock" title="New Arrivals" sub="Recently added to our warehouse" />
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))' }}>
                    {products.slice(0, 8).map((p) => <ProductCard key={p.id} p={p} />)}
                </div>
                <div className="text-center" style={{ marginTop: 28 }}><Link to="/shop" className="btn btn-ghost">View All Products →</Link></div>
            </div></section>

            {/* FEATURED */}
            {featured.length > 0 && <section className="section" style={{ background: 'var(--band)' }}><div className="container">
                <SectionHead eyebrow="Best Sellers" title="Farmers' Favorites" />
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))' }}>
                    {featured.map((p) => <ProductCard key={p.id} p={p} />)}
                </div>
            </div></section>}

            {/* SOCIAL PROOF */}
            {photos.length > 0 && <section className="section"><div className="container">
                <SectionHead eyebrow="Happy Customers" title="Delivered with love" sub="Real deliveries from real farms across the Northeast" />
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))' }}>
                    {photos.slice(0, 4).map((ph) => (
                        <div className="card" key={ph.id} style={{ overflow: 'hidden' }}>
                            <img src={ph.image_url} alt={ph.caption} style={{ width: '100%', height: 180, objectFit: 'cover' }} />
                            <div style={{ padding: 14 }}><div style={{ fontWeight: 800, fontSize: 14 }}>{ph.customer_name}</div><div className="muted" style={{ fontSize: 12 }}>📍 {ph.location}</div><p style={{ fontSize: 13, margin: '6px 0 0' }}>{ph.caption}</p></div>
                        </div>
                    ))}
                </div>
            </div></section>}

            {/* TIPS */}
            <section className="section" style={{ paddingTop: 0 }}><div className="container">
                <SectionHead eyebrow="From the Blog" title="Feeding Tips & Guides" />
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))' }}>
                    {TIPS.map((t) => (
                        <div className="card" key={t.title} style={{ padding: 22 }}>
                            <div style={{ fontSize: 34 }}>{t.icon}</div>
                            <h3 style={{ fontSize: 18, margin: '10px 0 6px' }}>{t.title}</h3>
                            <p className="muted" style={{ fontSize: 14 }}>{t.text}</p>
                            <span style={{ color: 'var(--primary-dark)', fontWeight: 800, fontSize: 14 }}>Read more →</span>
                        </div>
                    ))}
                </div>
            </div></section>
        </div>
    );
}
