import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';

const emptyForm = { name: '', moq: '1' };

export default function AdminCategories() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    const fetchCategories = async () => {
        setLoading(true);
        try {
            const res = await adminAPI.getCategories();
            setCategories(res.data.categories || []);
        } catch (err) {
            console.error(err);
            setError('Failed to load categories.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setError('');
        setShowModal(true);
    };

    const openEdit = (cat) => {
        setEditing(cat);
        setForm({ name: cat.name, moq: String(cat.moq) });
        setError('');
        setShowModal(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        try {
            const data = { name: form.name.trim(), moq: parseInt(form.moq, 10) || 1 };
            if (editing) {
                await adminAPI.updateCategory(editing.id, data);
            } else {
                await adminAPI.createCategory(data);
            }
            setShowModal(false);
            fetchCategories();
        } catch (err) {
            setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Failed to save category.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this category? Products using it will keep the old name.')) return;
        try {
            await adminAPI.deleteCategory(id);
            fetchCategories();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to delete category.');
        }
    };

    return (
        <div style={{ padding: '2rem 1rem', maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0 }}>Categories</h1>
                    <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
                        {categories.length} categor{categories.length !== 1 ? 'ies' : 'y'} total. MOQ is enforced when adding to cart.
                    </p>
                </div>
                <button onClick={openCreate} className="btn btn-primary" style={{ fontSize: '0.8125rem' }}>
                    + Add Category
                </button>
            </div>

            {error && !showModal && (
                <div style={{ padding: '0.75rem 1rem', backgroundColor: '#fff2f0', border: '1px solid #ffccc7', borderRadius: '8px', color: '#ff453a', marginBottom: '1rem' }}>
                    {error}
                </div>
            )}

            {loading ? (
                <div className="loading-container"><div className="spinner" /></div>
            ) : categories.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-tertiary)' }}>
                    No categories found. Add one to get started.
                </div>
            ) : (
                <div style={{ backgroundColor: 'white', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-secondary)' }}>
                                    <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Category</th>
                                    <th style={{ padding: '0.75rem 1rem', textAlign: 'right', fontWeight: 600, color: 'var(--text-secondary)' }}>MOQ (bags)</th>
                                    <th style={{ padding: '0.75rem 1rem', textAlign: 'center', fontWeight: 600, color: 'var(--text-secondary)' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {categories.map((cat) => (
                                    <tr key={cat.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                        <td style={{ padding: '0.75rem 1rem', fontWeight: 500 }}>{cat.name}</td>
                                        <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>{cat.moq}</td>
                                        <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>
                                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                                <button onClick={() => openEdit(cat)} style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', border: '1px solid var(--border)', borderRadius: '6px', backgroundColor: 'white', cursor: 'pointer', color: '#0071e3' }}>
                                                    Edit
                                                </button>
                                                <button onClick={() => handleDelete(cat.id)} style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', border: '1px solid #ff453a', borderRadius: '6px', backgroundColor: 'white', cursor: 'pointer', color: '#ff453a' }}>
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {showModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={() => setShowModal(false)}>
                    <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '1.5rem', maxWidth: '440px', width: '100%' }} onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: '0 0 1.25rem' }}>
                            {editing ? 'Edit Category' : 'Add Category'}
                        </h2>
                        {error && (
                            <div style={{ padding: '0.5rem 0.75rem', backgroundColor: '#fff2f0', border: '1px solid #ffccc7', borderRadius: '6px', color: '#ff453a', fontSize: '0.8125rem', marginBottom: '1rem' }}>
                                {error}
                            </div>
                        )}
                        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '0.25rem', color: 'var(--text-secondary)' }}>Name *</label>
                                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Poultry Feed" style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '0.875rem' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '0.25rem', color: 'var(--text-secondary)' }}>MOQ (bags) *</label>
                                <input type="number" min="1" required value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '0.875rem' }} />
                                <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: '0.375rem 0 0' }}>
                                    Minimum bags a customer must add to cart for products in this category.
                                </p>
                            </div>
                            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary" style={{ fontSize: '0.8125rem' }}>Cancel</button>
                                <button type="submit" disabled={saving} className="btn btn-primary" style={{ fontSize: '0.8125rem' }}>
                                    {saving ? 'Saving...' : editing ? 'Update Category' : 'Create Category'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
