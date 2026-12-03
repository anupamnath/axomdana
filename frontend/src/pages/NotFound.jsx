import { Link } from 'react-router-dom';
export default function NotFound() {
    return <div className="section text-center"><div className="container"><div style={{ fontSize: 70 }}>🐾</div><h1 style={{ fontSize: 40 }}>404</h1><p className="muted">This page wandered off the farm.</p><Link to="/" className="btn btn-primary" style={{ marginTop: 16 }}>Back to Home</Link></div></div>;
}
