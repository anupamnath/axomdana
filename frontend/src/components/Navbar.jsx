import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';

const ADMIN_LINK_STYLE = {
    padding: '0.5rem 0.875rem',
    fontSize: '0.9375rem',
    fontWeight: 500,
    color: 'var(--primary-dark)',
    textDecoration: 'none',
    borderRadius: 'var(--radius)',
    letterSpacing: '0.01em',
    transition: 'all 0.2s ease',
    backgroundColor: 'var(--primary-bg)',
};

export default function Navbar() {
    const { user, logout } = useAuth();
    const { cartCount } = useCart();
    const { items: wishlistItems } = useWishlist();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [hovered, setHovered] = useState(null);
    const [isMobile, setIsMobile] = useState(
        typeof window !== 'undefined' && window.innerWidth < 768
    );

    // Track viewport size for the mobile hamburger menu
    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    // Close the mobile menu on route change
    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    // Track scroll for elevated/frosted shadow
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const isHome = location.pathname === '/';

    // More transparent at top of page (especially on home with hero),
    // more opaque + shadowed after scroll for legibility.
    const baseAlpha = isHome ? 0.55 : 0.82;
    const scrolledAlpha = isHome ? 0.86 : 0.94;
    const alpha = scrolled ? scrolledAlpha : baseAlpha;
    const borderAlpha = scrolled ? 0.18 : 0.08;

    const linkStyle = (active = false) => ({
        padding: '0.5rem 0.875rem',
        fontSize: '0.9375rem',
        fontWeight: active ? 600 : 400,
        color: active ? 'var(--primary-dark)' : 'var(--text)',
        textDecoration: 'none',
        borderRadius: 'var(--radius)',
        letterSpacing: '0.01em',
        transition: 'all 0.2s ease',
        backgroundColor: active ? 'var(--primary-bg)' : 'transparent',
    });

    return (
        <>
            {/* Pawora-style announcement strip (deep purple) */}
            {!isHome && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        zIndex: 101,
                        backgroundColor: 'var(--indigo)',
                        color: 'rgba(255,255,255,0.92)',
                        fontSize: '0.8125rem',
                        letterSpacing: '0.06em',
                        textAlign: 'center',
                        padding: '0.45rem 1rem',
                    }}
                >
                    Free delivery across Assam on orders above ₹5,000
                </div>
            )}

            <nav
                style={{
                    position: 'fixed',
                    top: !isHome ? '2.125rem' : 0,
                    left: 0,
                    right: 0,
                    height: '4.25rem',
                    backgroundColor: `rgba(255, 255, 255, ${alpha})`,
                    backdropFilter: 'saturate(180%) blur(24px)',
                    WebkitBackdropFilter: 'saturate(180%) blur(24px)',
                    borderBottom: `1px solid rgba(18, 18, 18, ${borderAlpha})`,
                    boxShadow: scrolled
                        ? '0 4px 20px -8px rgba(18, 18, 18, 0.12)'
                        : 'none',
                    transition:
                        'background-color 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease',
                    zIndex: 100,
                }}
            >
                <div
                    className="container"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        height: '100%',
                        maxWidth: '1280px',
                    }}
                >
                    {/* Logo */}
                    <Link
                        to="/"
                        onMouseEnter={() => setHovered('logo')}
                        onMouseLeave={() => setHovered(null)}
                        style={{
                            fontSize: '1.375rem',
                            fontWeight: 600,
                            color: 'var(--text)',
                            textDecoration: 'none',
                            letterSpacing: '0.02em',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            transform:
                                hovered === 'logo' ? 'scale(1.02)' : 'scale(1)',
                            transition: 'transform 0.18s ease',
                        }}
                    >
                        <svg
                            width="30"
                            height="30"
                            viewBox="0 0 32 32"
                            fill="none"
                            aria-hidden="true"
                        >
                            <defs>
                                <linearGradient
                                    id="brand-grad"
                                    x1="0"
                                    y1="0"
                                    x2="32"
                                    y2="32"
                                    gradientUnits="userSpaceOnUse"
                                >
                                    <stop offset="0" stopColor="#2bbea1" />
                                    <stop offset="1" stopColor="#0b5e52" />
                                </linearGradient>
                            </defs>
                            <rect
                                width="32"
                                height="32"
                                rx="9"
                                fill="url(#brand-grad)"
                            />
                            <path
                                d="M16 6c-3.3 0-6 2.7-6 6 0 3.5 2.4 6.9 6 12 3.6-5.1 6-8.5 6-12 0-3.3-2.7-6-6-6z"
                                fill="white"
                                opacity="0.96"
                            />
                            <path
                                d="M14.5 13l1.5 1.5 1.5-1.5"
                                stroke="#0b5e52"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                fill="none"
                            />
                        </svg>
                        <span style={{ fontWeight: 600 }}>Axom Dana</span>
                    </Link>

                    {/* Desktop Nav */}
                    <div
                        style={{
                            display: isMobile ? 'none' : 'flex',
                            alignItems: 'center',
                            gap: '0.15rem',
                        }}
                    >
                        <Link
                            to="/"
                            style={linkStyle(location.pathname === '/')}
                            onMouseEnter={(e) => {
                                if (location.pathname !== '/') {
                                    e.currentTarget.style.backgroundColor =
                                        'var(--primary-bg)';
                                    e.currentTarget.style.color =
                                        'var(--primary-dark)';
                                }
                            }}
                            onMouseLeave={(e) => {
                                if (location.pathname !== '/') {
                                    e.currentTarget.style.backgroundColor =
                                        'transparent';
                                    e.currentTarget.style.color = 'var(--text)';
                                }
                            }}
                        >
                            Products
                        </Link>

                        {/* Wishlist Icon */}
                        {user && (
                            <Link
                                to="/wishlist"
                                aria-label="Wishlist"
                                style={{
                                    position: 'relative',
                                    padding: '0.5rem',
                                    margin: '0 0.25rem',
                                    color:
                                        location.pathname === '/wishlist'
                                            ? 'var(--text)'
                                            : 'var(--text)',
                                    textDecoration: 'none',
                                    borderRadius: '50%',
                                    transition: 'all 0.18s ease',
                                    display: 'flex',
                                    alignItems: 'center',
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor =
                                        'var(--primary-bg)';
                                    e.currentTarget.style.color = 'var(--text)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor =
                                        'transparent';
                                    e.currentTarget.style.color =
                                        location.pathname === '/wishlist'
                                            ? 'var(--text)'
                                            : 'var(--text)';
                                }}
                            >
                                <svg
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    fill={
                                        location.pathname === '/wishlist'
                                            ? 'currentColor'
                                            : 'none'
                                    }
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                </svg>
                                {wishlistItems.length > 0 && (
                                    <span
                                        className="badge"
                                        style={{
                                            position: 'absolute',
                                            top: 2,
                                            right: 2,
                                            minWidth: '1.05rem',
                                            height: '1.05rem',
                                            fontSize: '0.625rem',
                                            fontWeight: 700,
                                        }}
                                    >
                                        {wishlistItems.length}
                                    </span>
                                )}
                            </Link>
                        )}

                        {/* Cart Icon */}
                        <Link
                            to="/cart"
                            aria-label="Cart"
                            style={{
                                position: 'relative',
                                padding: '0.5rem',
                                margin: '0 0.25rem',
                                color: 'var(--text)',
                                textDecoration: 'none',
                                borderRadius: '50%',
                                transition: 'all 0.18s ease',
                                display: 'flex',
                                alignItems: 'center',
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor =
                                    'var(--primary-bg)';
                                e.currentTarget.style.color = 'var(--text)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor =
                                    'transparent';
                                e.currentTarget.style.color =
                                    'var(--text)';
                            }}
                        >
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <circle cx="9" cy="21" r="1" />
                                <circle cx="20" cy="21" r="1" />
                                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                            </svg>
                            {cartCount > 0 && (
                                <span
                                    className="badge"
                                    style={{
                                        position: 'absolute',
                                        top: 2,
                                        right: 2,
                                        minWidth: '1.05rem',
                                        height: '1.05rem',
                                        fontSize: '0.625rem',
                                        fontWeight: 700,
                                    }}
                                >
                                    {cartCount}
                                </span>
                            )}
                        </Link>

                        {user ? (
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.25rem',
                                    marginLeft: '0.5rem',
                                }}
                            >
                                {/* Admin Link - only for admin users */}
                                {user.is_admin && (
                                    <Link
                                        to="/admin"
                                        style={{
                                            padding: '0.5rem 0.875rem',
                                            fontSize: '0.8125rem',
                                            fontWeight: 600,
                                            color: '#0b5e52',
                                            textDecoration: 'none',
                                            borderRadius: '980px',
                                            transition: 'all 0.18s ease',
                                            backgroundColor:
                                                'var(--primary-bg)',
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor =
                                                '#d8efec';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor =
                                                'var(--primary-bg)';
                                        }}
                                    >
                                        Admin
                                    </Link>
                                )}
                                <Link
                                    to="/orders"
                                    style={linkStyle(
                                        location.pathname.startsWith('/orders')
                                    )}
                                    onMouseEnter={(e) => {
                                        if (
                                            !location.pathname.startsWith(
                                                '/orders'
                                            )
                                        ) {
                                            e.currentTarget.style.backgroundColor =
                                                'var(--primary-bg)';
                                            e.currentTarget.style.color =
                                                'var(--text)';
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        if (
                                            !location.pathname.startsWith(
                                                '/orders'
                                            )
                                        ) {
                                            e.currentTarget.style.backgroundColor =
                                                'transparent';
                                            e.currentTarget.style.color =
                                                'var(--text)';
                                        }
                                    }}
                                >
                                    Orders
                                </Link>
                                <Link
                                    to="/account"
                                    style={linkStyle(
                                        location.pathname === '/account'
                                    )}
                                    onMouseEnter={(e) => {
                                        if (
                                            location.pathname !== '/account'
                                        ) {
                                            e.currentTarget.style.backgroundColor =
                                                'var(--primary-bg)';
                                            e.currentTarget.style.color =
                                                'var(--text)';
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        if (
                                            location.pathname !== '/account'
                                        ) {
                                            e.currentTarget.style.backgroundColor =
                                                'transparent';
                                            e.currentTarget.style.color =
                                                'var(--text)';
                                        }
                                    }}
                                >
                                    Account
                                </Link>
                                <span
                                    style={{
                                        fontSize: '0.8125rem',
                                        color: 'var(--text-tertiary)',
                                        padding: '0 0.5rem',
                                        maxWidth: '120px',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                    }}
                                    title={user.name}
                                >
                                    {user.name?.split(' ')[0]}
                                </span>
                                <button
                                    onClick={handleLogout}
                                    className="btn btn-secondary btn-sm"
                                    style={{ fontSize: '0.8125rem' }}
                                >
                                    Logout
                                </button>
                            </div>
                        ) : (
                            <div
                                style={{
                                    display: 'flex',
                                    gap: '0.5rem',
                                    marginLeft: '0.5rem',
                                }}
                            >
                                <Link
                                    to="/login"
                                    className="btn btn-secondary btn-sm"
                                    style={{ fontSize: '0.8125rem' }}
                                >
                                    Sign In
                                </Link>
                                <Link
                                    to="/register"
                                    className="btn btn-primary btn-sm"
                                    style={{ fontSize: '0.8125rem' }}
                                >
                                    Get Started
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Mobile Controls - cart + hamburger */}
                    {isMobile && (
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                            }}
                        >
                            <Link
                                to="/cart"
                                aria-label="Cart"
                                style={{
                                    position: 'relative',
                                    padding: '0.5rem',
                                    color: 'var(--text)',
                                    textDecoration: 'none',
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                }}
                            >
                                <svg
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <circle cx="9" cy="21" r="1" />
                                    <circle cx="20" cy="21" r="1" />
                                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                                </svg>
                                {cartCount > 0 && (
                                    <span
                                        className="badge"
                                        style={{
                                            position: 'absolute',
                                            top: 2,
                                            right: 2,
                                            minWidth: '1.05rem',
                                            height: '1.05rem',
                                            fontSize: '0.625rem',
                                            fontWeight: 700,
                                        }}
                                    >
                                        {cartCount}
                                    </span>
                                )}
                            </Link>
                            <button
                                onClick={() => setMobileOpen((o) => !o)}
                                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                                aria-expanded={mobileOpen}
                                style={{
                                    padding: '0.5rem',
                                    color: 'var(--text)',
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <svg
                                    width="22"
                                    height="22"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                >
                                    {mobileOpen ? (
                                        <path d="M6 6l12 12M18 6L6 18" />
                                    ) : (
                                        <path d="M4 7h16M4 12h16M4 17h16" />
                                    )}
                                </svg>
                            </button>
                        </div>
                    )}
                </div>
            </nav>

            {/* Mobile Menu Panel */}
            {isMobile && mobileOpen && (
                <div
                    style={{
                        position: 'fixed',
                        top: !isHome ? '6.375rem' : '4.25rem',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(255, 255, 255, 0.98)',
                        backdropFilter: 'saturate(180%) blur(24px)',
                        WebkitBackdropFilter: 'saturate(180%) blur(24px)',
                        zIndex: 99,
                        padding: '1rem 1.5rem 2rem',
                        overflowY: 'auto',
                        animation: 'fadeIn 0.2s ease',
                    }}
                >
                    <nav
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.25rem',
                        }}
                    >
                        {[
                            { to: '/', label: 'Products' },
                            ...(user
                                ? [
                                      { to: '/wishlist', label: 'Wishlist' },
                                      { to: '/orders', label: 'Orders' },
                                      { to: '/account', label: 'Account' },
                                  ]
                                : []),
                            ...(user && user.is_admin
                                ? [{ to: '/admin', label: 'Admin' }]
                                : []),
                        ].map((item) => (
                            <Link
                                key={item.to}
                                to={item.to}
                                style={{
                                    padding: '0.875rem 1rem',
                                    fontSize: '1rem',
                                    fontWeight: 600,
                                    color: 'var(--text)',
                                    textDecoration: 'none',
                                    borderRadius: 'var(--radius)',
                                    transition:
                                        'background-color 0.15s ease',
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor =
                                        'var(--primary-bg)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor =
                                        'transparent';
                                }}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>
                    <div
                        style={{
                            marginTop: '1.25rem',
                            paddingTop: '1.25rem',
                            borderTop: '1px solid var(--border-light)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.625rem',
                        }}
                    >
                        {user ? (
                            <>
                                <div
                                    style={{
                                        fontSize: '0.875rem',
                                        color: 'var(--text-tertiary)',
                                        padding: '0 0.25rem',
                                    }}
                                >
                                    Signed in as {user.name}
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className="btn btn-secondary"
                                    style={{ width: '100%' }}
                                >
                                    Logout
                                </button>
                            </>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    className="btn btn-secondary"
                                    style={{ width: '100%' }}
                                >
                                    Sign In
                                </Link>
                                <Link
                                    to="/register"
                                    className="btn btn-primary"
                                    style={{ width: '100%' }}
                                >
                                    Get Started
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Spacer for fixed nav height (+ announcement strip) */}
            <div style={{ height: !isHome ? '6.375rem' : '4.25rem' }} aria-hidden="true" />
        </>
    );
}
