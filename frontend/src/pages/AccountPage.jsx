import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { addressesAPI } from '../services/api';

const emptyAddress = {
    full_name: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
};

export default function AccountPage() {
    const { user, updateProfile } = useAuth();
    const [profile, setProfile] = useState({ name: '', phone: '' });
    const [profileMsg, setProfileMsg] = useState('');
    const [profileError, setProfileError] = useState('');
    const [addresses, setAddresses] = useState([]);
    const [loadingAddresses, setLoadingAddresses] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyAddress);
    const [formError, setFormError] = useState('');
    const [formMsg, setFormMsg] = useState('');

    useEffect(() => {
        if (user) {
            setProfile({ name: user.name || '', phone: user.phone || '' });
        }
        fetchAddresses();
    }, [user]);

    const fetchAddresses = async () => {
        setLoadingAddresses(true);
        try {
            const res = await addressesAPI.getAll();
            setAddresses(res.data.addresses || []);
        } catch (err) {
            console.error('Fetch addresses error:', err);
        } finally {
            setLoadingAddresses(false);
        }
    };

    const handleProfileSave = async (e) => {
        e.preventDefault();
        setProfileMsg('');
        setProfileError('');
        try {
            await updateProfile({ name: profile.name, phone: profile.phone });
            setProfileMsg('Profile updated successfully.');
        } catch (err) {
            setProfileError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || 'Failed to update profile.');
        }
    };

    const startEdit = (addr) => {
        setEditingId(addr.id);
        setForm({
            full_name: addr.full_name || '',
            phone: addr.phone || '',
            address_line1: addr.address_line1 || '',
            address_line2: addr.address_line2 || '',
            city: addr.city || '',
            state: addr.state || '',
            pincode: addr.pincode || '',
        });
        setShowForm(true);
    };

    const handleAddressSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        setFormMsg('');
        const payload = {
            full_name: form.full_name,
            phone: form.phone,
            address_line1: form.address_line1,
            address_line2: form.address_line2 || null,
            city: form.city,
            state: form.state,
            pincode: form.pincode,
        };
        try {
            if (editingId) {
                await addressesAPI.update(editingId, payload);
            } else {
                await addressesAPI.create(payload);
            }
            setShowForm(false);
            setEditingId(null);
            setForm(emptyAddress);
            await fetchAddresses();
        } catch (err) {
            setFormError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || 'Failed to save address.');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this address?')) return;
        try {
            await addressesAPI.remove(id);
            await fetchAddresses();
        } catch (err) {
            setFormError(err.response?.data?.error || 'Failed to delete address.');
        }
    };

    const handleSetDefault = async (id) => {
        try {
            await addressesAPI.setDefault(id);
            await fetchAddresses();
        } catch (err) {
            console.error('Set default error:', err);
        }
    };

    const inputStyle = {
        width: '100%',
        padding: '0.625rem 0.875rem',
        border: '1.5px solid var(--border-light)',
        borderRadius: 'var(--radius)',
        fontSize: '0.9375rem',
        outline: 'none',
        background: 'transparent',
        color: 'var(--text)',
        transition: 'border-color 0.18s ease',
    };

    const fieldLabelStyle = { display: 'block', fontSize: '0.8125rem', fontWeight: 600, marginBottom: '0.375rem' };

    return (
        <div className="container" style={{ maxWidth: '980px', paddingTop: '2rem', paddingBottom: '4rem' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem', letterSpacing: '-0.03em' }}>
                My Account
            </h1>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', alignItems: 'start' }}>
                {/* Profile */}
                <div
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderRadius: 'var(--radius-lg)',
                        boxShadow: 'var(--shadow)',
                        padding: '1.75rem',
                    }}
                >
                    <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1.25rem', letterSpacing: '-0.02em' }}>
                        Profile Details
                    </h3>
                    <form onSubmit={handleProfileSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div>
                            <label style={fieldLabelStyle}>Email</label>
                            <input type="email" value={user?.email || ''} disabled style={{ ...inputStyle, opacity: 0.6 }} />
                        </div>
                        <div>
                            <label style={fieldLabelStyle}>Full Name</label>
                            <input
                                type="text"
                                value={profile.name}
                                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                                style={inputStyle}
                                required
                            />
                        </div>
                        <div>
                            <label style={fieldLabelStyle}>Phone</label>
                            <input
                                type="text"
                                value={profile.phone}
                                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                                placeholder="10-15 digits"
                                style={inputStyle}
                            />
                        </div>
                        {profileMsg && (
                            <p style={{ fontSize: '0.875rem', color: 'var(--success)', fontWeight: 600 }}>{profileMsg}</p>
                        )}
                        {profileError && (
                            <p style={{ fontSize: '0.875rem', color: 'var(--danger)', fontWeight: 600 }}>{profileError}</p>
                        )}
                        <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                            Save Changes
                        </button>
                    </form>
                </div>

                {/* Address Book */}
                <div
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderRadius: 'var(--radius-lg)',
                        boxShadow: 'var(--shadow)',
                        padding: '1.75rem',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                        <h3 style={{ fontSize: '1.125rem', fontWeight: 700, letterSpacing: '-0.02em' }}>Address Book</h3>
                        <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                                setShowForm(!showForm);
                                setEditingId(null);
                                setForm(emptyAddress);
                            }}
                            style={{ borderRadius: '980px' }}
                        >
                            {showForm && !editingId ? 'Cancel' : '+ New Address'}
                        </button>
                    </div>

                    {formError && (
                        <p style={{ fontSize: '0.875rem', color: 'var(--danger)', fontWeight: 600, marginBottom: '0.75rem' }}>{formError}</p>
                    )}

                    {showForm && (
                        <form onSubmit={handleAddressSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', marginBottom: '1.5rem' }}>
                            <div>
                                <label style={fieldLabelStyle}>Full Name</label>
                                <input type="text" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} style={inputStyle} />
                            </div>
                            <div>
                                <label style={fieldLabelStyle}>Phone</label>
                                <input type="text" required pattern="[+]?[0-9 ]{10,15}" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={inputStyle} />
                            </div>
                            <div>
                                <label style={fieldLabelStyle}>Address Line 1</label>
                                <input type="text" required value={form.address_line1} onChange={(e) => setForm({ ...form, address_line1: e.target.value })} style={inputStyle} />
                            </div>
                            <div>
                                <label style={fieldLabelStyle}>Address Line 2 (optional)</label>
                                <input type="text" value={form.address_line2} onChange={(e) => setForm({ ...form, address_line2: e.target.value })} style={inputStyle} />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                                <div>
                                    <label style={fieldLabelStyle}>City</label>
                                    <input type="text" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} style={inputStyle} />
                                </div>
                                <div>
                                    <label style={fieldLabelStyle}>State</label>
                                    <input type="text" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} style={inputStyle} />
                                </div>
                            </div>
                            <div>
                                <label style={fieldLabelStyle}>Pincode</label>
                                <input type="text" required pattern="[0-9]{6}" title="6-digit pincode" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} style={inputStyle} />
                            </div>
                            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                                {editingId ? 'Update Address' : 'Save Address'}
                            </button>
                        </form>
                    )}

                    {loadingAddresses ? (
                        <div className="loading-container" style={{ minHeight: '100px' }}>
                            <div className="spinner" />
                        </div>
                    ) : addresses.length === 0 ? (
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem' }}>
                            No saved addresses yet. Add one for faster checkout.
                        </p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                            {addresses.map((addr) => (
                                <div
                                    key={addr.id}
                                    style={{
                                        padding: '1rem',
                                        border: `1.5px solid ${addr.is_default ? 'var(--primary)' : 'var(--border-light)'}`,
                                        borderRadius: 'var(--radius)',
                                        position: 'relative',
                                    }}
                                >
                                    {addr.is_default && (
                                        <span
                                            style={{
                                                position: 'absolute',
                                                top: '-0.5rem',
                                                right: '0.875rem',
                                                backgroundColor: 'var(--primary)',
                                                color: '#fff',
                                                fontSize: '0.625rem',
                                                fontWeight: 700,
                                                padding: '0.125rem 0.5rem',
                                                borderRadius: '980px',
                                            }}
                                        >
                                            DEFAULT
                                        </span>
                                    )}
                                    <p style={{ fontWeight: 700, fontSize: '0.9375rem' }}>{addr.full_name}</p>
                                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                                        {[addr.address_line1, addr.address_line2].filter(Boolean).join(', ')}
                                    </p>
                                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                                        {addr.city}, {addr.state} - {addr.pincode}
                                    </p>
                                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{addr.phone}</p>
                                    <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem' }}>
                                        {!addr.is_default && (
                                            <button className="btn btn-secondary btn-sm" onClick={() => handleSetDefault(addr.id)} style={{ borderRadius: '980px' }}>
                                                Set Default
                                            </button>
                                        )}
                                        <button className="btn btn-secondary btn-sm" onClick={() => startEdit(addr)} style={{ borderRadius: '980px' }}>
                                            Edit
                                        </button>
                                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(addr.id)} style={{ borderRadius: '980px' }}>
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
