import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { addressesAPI } from '../services/api';
import { useToast } from '../components/Toast';
import { Modal, Empty } from '../components/ui';
const BLANK = { label: 'Home', full_name: '', phone: '', address_line1: '', address_line2: '', city: '', state: 'Assam', pincode: '' };
export default function AccountPage() {
    const { user, logout, updateProfile } = useAuth();
    const toast = useToast();
    const nav = useNavigate();
    const [tab, setTab] = useState('profile');
    const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '', password: '' });
    const [addresses, setAddresses] = useState([]);
    const [modal, setModal] = useState(false);
    const [form, setForm] = useState(BLANK);
    const [editId, setEditId] = useState(null);
    const loadAddr = () => addressesAPI.getAll().then((r) => setAddresses(r.data.addresses || [])).catch(() => {});
    useEffect(() => { loadAddr(); }, []);
    const saveProfile = async (e) => {
        e.preventDefault();
        try { const data = { name: profile.name, phone: profile.phone }; if (profile.password) data.password = profile.password; await updateProfile(data); toast.success('Profile updated'); setProfile((p) => ({ ...p, password: '' })); }
        catch (e2) { toast.error(e2.response?.data?.error || 'Update failed'); }
    };
    const openAdd = () => { setForm({ ...BLANK, full_name: user?.name || '', phone: user?.phone || '' }); setEditId(null); setModal(true); };
    const openEdit = (a) => { setForm({ ...BLANK, ...a }); setEditId(a.id); setModal(true); };
    const saveAddr = async () => {
        try { if (editId) await addressesAPI.update(editId, form); else await addressesAPI.create(form); toast.success('Address saved'); setModal(false); loadAddr(); }
        catch (e) { toast.error(e.response?.data?.error || 'Could not save'); }
    };
    const delAddr = async (id) => { if (!confirm('Delete address?')) return; await addressesAPI.remove(id); loadAddr(); };
    const setDefault = async (id) => { await addressesAPI.setDefault(id); loadAddr(); };
    if (!user) return <div className="container section"><Empty icon="🔒" title="Please login" /><div className="text-center"><Link to="/login" className="btn btn-primary">Login</Link></div></div>;
    return (
        <div className="section"><div className="container">
            <div className="flex between center wrap gap" style={{ marginBottom: 20 }}>
                <h1 style={{ fontSize: 30 }}>👤 My Account</h1>
                <button className="btn btn-outline btn-sm" onClick={() => { logout(); nav('/'); }}>Logout</button>
            </div>
            <div className="flex gap" style={{ marginBottom: 20 }}>
                {[['profile', 'Profile'], ['addresses', 'Addresses']].map(([k, l]) => <button key={k} className={'chip' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{l}</button>)}
                <Link to="/orders" className="chip">My Orders</Link><Link to="/wishlist" className="chip">Wishlist</Link>
            </div>
            {tab === 'profile' && <div className="card" style={{ padding: 24, maxWidth: 520 }}>
                <form onSubmit={saveProfile}>
                    <div className="field"><label className="label">Email</label><input className="input" value={user.email} disabled /></div>
                    <div className="field"><label className="label">Full Name</label><input className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
                    <div className="field"><label className="label">Phone</label><input className="input" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></div>
                    <div className="field"><label className="label">New Password (leave blank to keep)</label><input className="input" type="password" value={profile.password} onChange={(e) => setProfile({ ...profile, password: e.target.value })} /></div>
                    <button className="btn btn-primary">Save Changes</button>
                </form>
            </div>}
            {tab === 'addresses' && <div>
                <button className="btn btn-primary btn-sm" style={{ marginBottom: 16 }} onClick={openAdd}>+ Add Address</button>
                {addresses.length === 0 ? <Empty icon="📍" title="No saved addresses" /> : <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))' }}>
                    {addresses.map((a) => (
                        <div className="card" key={a.id} style={{ padding: 18 }}>
                            <div className="flex between center"><b>{a.label || 'Address'}</b>{a.is_default && <span className="tag" style={{ background: 'var(--green)', color: '#fff' }}>Default</span>}</div>
                            <p className="muted" style={{ fontSize: 14, margin: '8px 0' }}>{a.full_name}<br />{a.address || [a.address_line1, a.address_line2, a.city, a.state, a.pincode].filter(Boolean).join(', ')}<br />📞 {a.phone}</p>
                            <div className="flex gap-sm wrap">
                                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(a)}>Edit</button>
                                {!a.is_default && <button className="btn btn-outline btn-sm" onClick={() => setDefault(a.id)}>Set Default</button>}
                                <button className="btn btn-danger btn-sm" onClick={() => delAddr(a.id)}>Delete</button>
                            </div>
                        </div>
                    ))}
                </div>}
            </div>}
            <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Edit Address' : 'Add Address'}>
                <div className="field"><label className="label">Label</label><input className="input" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Home / Work" /></div>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <div className="field"><label className="label">Full Name</label><input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
                    <div className="field"><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                </div>
                <div className="field"><label className="label">Address Line 1</label><input className="input" value={form.address_line1} onChange={(e) => setForm({ ...form, address_line1: e.target.value })} /></div>
                <div className="field"><label className="label">Address Line 2</label><input className="input" value={form.address_line2} onChange={(e) => setForm({ ...form, address_line2: e.target.value })} /></div>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
                    <div className="field"><label className="label">City</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                    <div className="field"><label className="label">State</label><input className="input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
                    <div className="field"><label className="label">PIN</label><input className="input" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} /></div>
                </div>
                <button className="btn btn-primary btn-block" onClick={saveAddr}>Save Address</button>
            </Modal>
        </div></div>
    );
}
