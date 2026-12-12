import { Link } from 'react-router-dom';

const FOOTER_HEADING = {
    color: 'var(--primary-dark)',
    fontSize: '1rem',
    fontWeight: 500,
    textTransform: 'capitalize',
    letterSpacing: '0.04em',
    marginBottom: '0.875rem',
};

const SOCIALS = [
    {
        label: 'Facebook',
        path: 'M14 8.5V7a1.5 1.5 0 0 1 1.5-1.5H17V2.5h-2.5A4 4 0 0 0 10.5 6.5v2H8v3h2.5v10h3.5v-10h2.6l.4-3h-3z',
    },
    {
        label: 'Instagram',
        path: 'M10 5.5h8A4.5 4.5 0 0 1 22.5 10v8a4.5 4.5 0 0 1-4.5 4.5h-8A4.5 4.5 0 0 1 5.5 18v-8A4.5 4.5 0 0 1 10 5.5zm4 4.6a3.9 3.9 0 1 0 0 7.8 3.9 3.9 0 0 0 0-7.8zm0 2.2a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm4.3-3.1a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
    },
    {
        label: 'X',
        path: 'M17.5 4h3l-6.6 7.6L21.7 22h-6.1l-4.8-6.3L5.3 22h-3l7-8L3.4 4h6.2l4.3 5.7L17.5 4zm-1 16h1.7L8.6 5.7H6.8L16.5 20z',
    },
];

/**
 * Pawora "footer-v18"-style site footer.
 * Teal heading bars, mint links, newsletter input,
 * social circles and a mint copyright strip.
 */
export default function Footer() {
    return (
        <footer style={{ backgroundColor: '#ffffff', marginTop: '3rem' }}>
            <div
                className="container"
                style={{
                    padding: '3.5rem 1.5rem 2.5rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: '2.5rem',
                }}
            >
                {/* Brand column */}
                <div>
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            marginBottom: '1rem',
                        }}
                    >
                        <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                            <rect width="32" height="32" rx="9" fill="#108474" />
                            <path
                                d="M16 6c-3.3 0-6 2.7-6 6 0 3.5 2.4 6.9 6 12 3.6-5.1 6-8.5 6-12 0-3.3-2.7-6-6-6z"
                                fill="white"
                                opacity="0.96"
                            />
                        </svg>
                        <span style={{ color: 'var(--text)', fontWeight: 600, fontSize: '1.25rem', letterSpacing: '0.02em' }}>
                            Axom Dana
                        </span>
                    </div>
                    <h4 className="heading-bar" style={{ ...FOOTER_HEADING, marginBottom: '0.75rem' }}>
                        About Us
                    </h4>
                    <p style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '1.25rem' }}>
                        Premium animal feed &amp; livestock nutrition, delivered
                        by the truckload straight from Beharbari, Guwahati to
                        farms across Assam.
                    </p>
                    {/* Social circles */}
                    <div style={{ display: 'flex', gap: '0.625rem' }}>
                        {SOCIALS.map((s) => (
                            <a
                                key={s.label}
                                href="#"
                                aria-label={s.label}
                                onClick={(e) => e.preventDefault()}
                                style={{
                                    width: '2.375rem',
                                    height: '2.375rem',
                                    borderRadius: '50%',
                                    backgroundColor: 'var(--primary-bg)',
                                    color: 'var(--primary-dark)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'var(--transition-fast)',
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = 'var(--primary)';
                                    e.currentTarget.style.color = 'white';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = 'var(--primary-bg)';
                                    e.currentTarget.style.color = 'var(--primary-dark)';
                                }}
                            >
                                <svg width="17" height="17" viewBox="0 0 28 28" fill="currentColor">
                                    <path d={s.path} />
                                </svg>
                            </a>
                        ))}
                    </div>
                </div>

                {/* Shop column */}
                <div>
                    <h4 className="heading-bar" style={FOOTER_HEADING}>Shop</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                        {['Poultry Feed', 'Cattle Feed', 'Fish Feed', 'Supplements'].map((item) => (
                            <Link
                                key={item}
                                to={`/?category=${encodeURIComponent(item)}`}
                                style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem', fontWeight: 400 }}
                            >
                                {item}
                            </Link>
                        ))}
                    </div>
                </div>
                {/* Company column */}
                <div>
                    <h4 className="heading-bar" style={FOOTER_HEADING}>Company</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                        {['About Us', 'Contact', 'Privacy Policy', 'Terms'].map((item) => (
                            <span
                                key={item}
                                style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem', cursor: 'pointer' }}
                            >
                                {item}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Newsletter column */}
                <div>
                    <h4 className="heading-bar" style={FOOTER_HEADING}>Newsletter</h4>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.875rem', lineHeight: 1.6 }}>
                        Get exclusive deals &amp; bulk pricing alerts.
                    </p>
                    <form
                        onSubmit={(e) => e.preventDefault()}
                        style={{
                            display: 'flex',
                            border: '1.5px solid var(--border-light)',
                            borderRadius: 'var(--radius)',
                            overflow: 'hidden',
                        }}
                    >
                        <input
                            type="email"
                            required
                            placeholder="Your email address"
                            aria-label="Email for newsletter"
                            style={{
                                flex: 1,
                                minWidth: 0,
                                border: 'none',
                                outline: 'none',
                                padding: '0.625rem 0.875rem',
                                fontSize: '0.875rem',
                                fontFamily: 'inherit',
                                color: 'var(--text)',
                            }}
                        />
                        <button
                            type="submit"
                            aria-label="Subscribe"
                            style={{
                                width: '2.75rem',
                                backgroundColor: 'var(--primary)',
                                color: 'white',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M5 12h14M12 5l7 7-7 7" />
                            </svg>
                        </button>
                    </form>
                    <div style={{ marginTop: '1.25rem', fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                        <p>Beharbari, Guwahati</p>
                        <p>Assam, India</p>
                        <p style={{ color: 'var(--primary-dark)', fontWeight: 500 }}>info@axomdana.in</p>
                    </div>
                </div>
            </div>
            {/* Mint copyright strip */}
            <div
                style={{
                    borderTop: '1px solid var(--border-light)',
                    backgroundColor: 'var(--primary-bg)',
                    padding: '1rem 1.5rem',
                }}
            >
                <div
                    className="container"
                    style={{
                        maxWidth: '1280px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                        fontSize: '0.8125rem',
                        color: 'var(--primary-dark)',
                    }}
                >
                    <p>&copy; {new Date().getFullYear()} Axom Dana LLC. All rights reserved.</p>
                    <p>Made with ❤️ in Assam, India</p>
                </div>
            </div>
        </footer>
    );
}