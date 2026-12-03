import { useEffect, useState } from 'react';
import { adminAPI } from '../../services/api';
import { useToast } from '../../components/Toast';
import { Modal, Spinner, Empty } from '../../components/ui';
export default function AdminCategories() {
    const toast = useToast();
    const [cats, setCats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [form, setForm] = useState({ name: '', moq: 1 });
    const [editId, setEditId] = useState(null);
    const load = () => { setLoading(true); adminAPI.getCategories().then((r) => { setCats(r.data.categories || []); setLoading(false); }).catch(() => setLoading(false)); };
    useEffect(load, []);
    const open = (c) => { setForm(c ? { name: c.name, moq: c.moq } : { name: '', moq: 1 }); setEditId(c?.id || null); setModal(true); };
    const save = async () => { try { if (editId) await adminAPI.updateCategory(editId, form); else await adminAPI.createCategory(form); toast.success('Saved'); setModal(false); load(); } catch (e) { toast.error(e.response?.data?.error || 'Failed'); } };
    const del = async (id) => { if (!confirm('Delete category?')) return; try { await adminAPI.deleteCategory(id); load(); } catch (e) { toast.error(e.response?.data?.error || 'Failed'); } };
    if (loading) return <Spinner />;
    return (
        <div>
            <div className="admin-head"><h1>🏷️ Categories</h1><button className="btn btn-primary btn-sm" onClick={() => open(null)}>+ Add Category</button></div>
            {cats.length === 0 ? <Empty title="No categories" /> : <div className="card" style={{ padding: 8 }}>
                <table className="table"><thead><tr><th>Name</th><th>Min Order Qty (MOQ)</th><th></th></tr></thead>
                    <tbody>{cats.map((c) => <tr key={c.id}><td style={{ fontWeight: 800 }}>{c.name}</td><td>{c.moq} bags</td><td><button className="btn btn-ghost btn-sm" onClick={() => open(c)}>Edit</button> <button className="btn btn-danger btn-sm" onClick={() => del(c.id)}>Delete</button></td></tr>)}</tbody>
                </table>
            </div>}
            <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Edit Category' : 'Add Category'}>
                <div className="field"><label className="label">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="field"><label className="label">Minimum Order Quantity (bags)</label><input className="input" type="number" min="1" value={form.moq} onChange={(e) => setForm({ ...form, moq: parseInt(e.target.value) || 1 })} /></div>
                <button className="btn btn-primary btn-block" onClick={save}>Save</button>
            </Modal>
        </div>
    );
}
