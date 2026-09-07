import { Link } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';

const getItemPrice = (item) => {
    const wp = item.wholesale_price !== null && item.wholesale_price !== undefined ? item.wholesale_price : item.price;
    return parseFloat(wp);
};

export default function WishlistPage() {
    const { items, loading, toggle } = useWishlist();

    const formatINR = (amount) => {
        return '₹' + Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    if (loading) {
        return (
            <div className="loading-container" style={{ minHeight: '60vh' }}>
                <div className="spinner" />
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <div className="container" style={{ textAlign: 'center', padding: '6rem 1rem' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1.5rem', lineHeight: 1 }}>🤍</div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem', letterSpacing: '-0.03em' }}>
                    Your wishlist is empty
                </h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '1.0625rem' }}>
                    Save products you like and find them here anytime.
                </p>
                <Link to="/" className="btn btn-primary btn-lg" style={{ padding: '0.875rem 2.5rem' }}>
                    Browse Products
                </Link>
            </div>
        );
    }

    return (
        <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem', letterSpacing: '-0.03em' }}>
                My Wishlist
                <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-secondary)', marginLeft: '0.75rem' }}>
                    {items.length} saved {items.length === 1 ? 'product' : 'products'}
                </span>
            </h1>

            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: '1.25rem',
                }}
            >
                {items.map((item, index) => (
                    <div
                        key={item.id}
                        className="animate-fade-in-up"
                        style={{
                            animationDelay: `${index * 0.05}s`,
                            backgroundColor: 'var(--bg-card)',
                            borderRadius: 'var(--radius-lg)',
                            boxShadow: 'var(--shadow)',
                            overflow: 'hidden',
                            transition: 'var(--transition)',
                            display: 'flex',
                            flexDirection: 'column',
                        }}
                    >
                        <Link to={`/products/${item.slug}`} style={{ display: 'block', position: 'relative' }}>
                            <img
                                src={item.image_url}
                                alt={item.name}
                                style={{
                                    width: '100%',
                                    height: '180px',
                                    objectFit: 'cover',
                                    display: 'block',
                                }}
                            />
                            {item.stock <= 0 && (
                                <span
                                    style={{
                                        position: 'absolute',
                                        top: '0.75rem',
                                        left: '0.75rem',
                                        backgroundColor: 'rgba(15, 23, 42, 0.75)',
                                        color: '#fff',
                                        fontSize: '0.6875rem',
                                        fontWeight: 700,
                                        padding: '0.25rem 0.625rem',
                                        borderRadius: '980px',
                                    }}
                                >
                                    OUT OF STOCK
                                </span>
                            )}
                        </Link>
                        <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                            <Link
                                to={`/products/${item.slug}`}
                                style={{
                                    fontWeight: 600,
                                    color: 'var(--text)',
                                    textDecoration: 'none',
                                    fontSize: '0.9375rem',
                                    lineHeight: 1.3,
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                    transition: 'var(--transition-fast)',
                                }}
                                onMouseEnter={(e) => (e.target.style.color = 'var(--primary)')}
                                onMouseLeave={(e) => (e.target.style.color = 'var(--text)')}
                            >
                                {item.name}
                            </Link>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: 'auto' }}>
                                <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                                    {formatINR(getItemPrice(item))}
                                </span>
                                {item.mrp && item.mrp > getItemPrice(item) && (
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textDecoration: 'line-through' }}>
                                        {formatINR(item.mrp)}
                                    </span>
                                )}
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                                <Link
                                    to={`/products/${item.slug}`}
                                    className="btn btn-primary btn-sm"
                                    style={{ flex: 1, textAlign: 'center', borderRadius: '980px' }}
                                >
                                    View
                                </Link>
                                <button
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => toggle(item.product_id)}
                                    style={{ borderRadius: '980px', padding: '0.375rem 0.75rem' }}
                                    title="Remove from wishlist"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
