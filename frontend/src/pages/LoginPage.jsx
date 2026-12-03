import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
export default function LoginPage() {
    const { login } = useAuth();
    const toast = useToast();
    const nav = useNavigate();
    const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
    const submit = async (e) => {
        e.preventDefault(); setErr(''); setBusy(true);
        try { const d = await login(email, password); toast.success('Welcome back!'); nav(d.user?.is_admin ? '/admin' : '/'); }
        catch (e2) { setErr(e2.response?.data?.error || 'Login failed'); }
        setBusy(false);
    };
    return (
        <div className="section"><div className="container" style={{ maxWidth: 440 }}>
            <div className="card" style={{ padding: 32 }}>
                <div className="text-center" style={{ marginBottom: 20 }}><div style={{ fontSize: 40 }}>🌾</div><h1 style={{ fontSize: 26 }}>Welcome back</h1><p className="muted">Login to your Axom Dana account</p></div>
                <form onSubmit={submit}>
                    <div className="field"><label className="label">Email</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
                    <div className="field"><label className="label">Password</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
                    {err && <div className="err" style={{ marginBottom: 12 }}>{err}</div>}
                    <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Logging in…' : 'Login →'}</button>
                </form>
                <p className="text-center muted" style={{ marginTop: 18, fontSize: 14 }}>New here? <Link to="/register" style={{ color: 'var(--primary-dark)', fontWeight: 800 }}>Create an account</Link></p>
            </div>
        </div></div>
    );
}
