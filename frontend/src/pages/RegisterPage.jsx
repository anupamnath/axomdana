import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
export default function RegisterPage() {
    const { register } = useAuth();
    const toast = useToast();
    const nav = useNavigate();
    const [form, setForm] = useState({ name: '', email: '', password: '' });
    const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
    const submit = async (e) => {
        e.preventDefault(); setErr(''); setBusy(true);
        try { await register(form.name, form.email, form.password); toast.success('Account created!'); nav('/'); }
        catch (e2) { setErr(e2.response?.data?.error || e2.response?.data?.errors?.[0]?.msg || 'Registration failed'); }
        setBusy(false);
    };
    return (
        <div className="section"><div className="container" style={{ maxWidth: 440 }}>
            <div className="card" style={{ padding: 32 }}>
                <div className="text-center" style={{ marginBottom: 20 }}><div style={{ fontSize: 40 }}>🐣</div><h1 style={{ fontSize: 26 }}>Join Axom Dana</h1><p className="muted">Farm-fresh feed, delivered to you</p></div>
                <form onSubmit={submit}>
                    <div className="field"><label className="label">Full Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                    <div className="field"><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
                    <div className="field"><label className="label">Password</label><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} /></div>
                    {err && <div className="err" style={{ marginBottom: 12 }}>{err}</div>}
                    <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating…' : 'Create Account →'}</button>
                </form>
                <p className="text-center muted" style={{ marginTop: 18, fontSize: 14 }}>Already have an account? <Link to="/login" style={{ color: 'var(--primary-dark)', fontWeight: 800 }}>Login</Link></p>
            </div>
        </div></div>
    );
}
