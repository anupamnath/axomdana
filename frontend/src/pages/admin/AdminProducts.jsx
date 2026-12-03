import { useEffect, useState } from 'react';
import { adminAPI, uploadAPI } from '../../services/api';
import { useToast } from '../../components/Toast';
import { Modal, Spinner, money, Empty } from '../../components/ui';
const BLANK = { name: '', slug: '', description: '', price: '', mrp: '', wholesale_price: '', category: '', stock: 0, image_url: '', is_featured: false };
export default function AdminProducts() {
    const toast = useToast();
    const [products, setProducts] = useState([]);
    const [cats, setCats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [form, setForm] = useState(BLANK);
    const [editId, setEditId] = useState(null);
    const [q, setQ] = useState('');
    const load = () => { setLoading(true); adminAPI.getProducts({ limit: 200 }).then((r) => { setProducts(r.data.products || []); setLoading(false); }).catch(() => setLoading(false)); };
    useEffect(() => { load(); adminAPI.getCategories().then((r) => setCats(r.data.categories || [])).catch(() => {}); }, []);
    const open = (p) => { setForm(p ? { ...BLANK, ...p, mrp: p.mrp ?? '', wholesale_price: p.wholesale_price ?? '' } : BLANK); setEditId(p?.id || null); setModal(true); };
    const upload = async (e) => { const f = e.target.files[0]; if (!f) return; const fd = new FormData(); fd.append('image', f); try { const r = await uploadAPI.uploadImage(fd); setForm((s) => ({ ...s, image_url: r.data.url || r.data.image_url || r.data.imageUrl })); toast.success('Image uploaded'); } catch { toast.error('Upload failed'); } };
    const save = async () => {
        const payload = { ...form, price: parseFloat(form.price), mrp: form.mrp ? parseFloat(form.mrp) : null, wholesale_price: form.wholesale_price ? parseFloat(form.wholesale_price) : null, stock: parseInt(form.stock) || 0 };
        if (!payload.slug) payload.slug = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        try { if (editId) await adminAPI.updateProduct(editId, payload); else await adminAPI.createProduct(payload); toast.success('Saved'); setModal(false); load(); }
        catch (e) { toast.error(e.response?.data?.error || e.response?.data?.errors?.[0]?.msg || 'Failed'); }
    };
    const del = async (id) => { if (!confirm('Delete product?')) return; try { await adminAPI.deleteProduct(id); load(); } catch (e) { toast.error(e.response?.data?.error || 'Failed'); } };
    const list = products.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()));
    if (loading) return <Spinner />;
    return (
        <div>
            <div className="admin-head"><h1>📦 Products</h1><div className="flex gap-sm"><input className="input" style={{ width: 200 }} placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn btn-primary btn-sm" onClick={() => open(null)}>+ Add Product</button></div></div>
            {list.length === 0 ? <Empty title="No products" /> : <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
                <table className="table"><thead><tr><th></th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Featured</th><th></th></tr></thead>
                    <tbody>{list.map((p) => <tr key={p.id}><td><img src={p.image_url} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }} /></td><td style={{ fontWeight: 800 }}>{p.name}</td><td>{p.category}</td><td>{money(p.wholesale_price ?? p.price)}</td><td><b style={{ color: p.stock === 0 ? 'var(--red)' : p.stock <= 20 ? 'var(--amber)' : 'var(--green)' }}>{p.stock}</b></td><td>{p.is_featured ? '⭐' : '—'}</td><td><button className="btn btn-ghost btn-sm" onClick={() => open(p)}>Edit</button> <button className="btn btn-danger btn-sm" onClick={() => del(p.id)}>Delete</button></td></tr>)}</tbody>
                </table>
            </div>}
            <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Edit Product' : 'Add Product'} wide>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <div className="field"><label className="label">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                    <div className="field"><label className="label">Slug (auto if blank)</label><input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></div>
                    <div className="field"><label className="label">Category</label><select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="">Select…</option>{cats.map((c) => <option key={c.id || c.name} value={c.name}>{c.name}</option>)}</select></div>
                    <div className="field"><label className="label">Stock</label><input className="input" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
                    <div className="field"><label className="label">Price (₹)</label><input className="input" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
                    <div className="field"><label className="label">MRP (₹)</label><input className="input" type="number" value={form.mrp} onChange={(e) => setForm({ ...form, mrp: e.target.value })} /></div>
                    <div className="field"><label className="label">Wholesale Price (₹)</label><input className="input" type="number" value={form.wholesale_price} onChange={(e) => setForm({ ...form, wholesale_price: e.target.value })} /></div>
                    <div className="field"><label className="label">Featured</label><label className="chip"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} /> Show as featured</label></div>
                </div>
                <div className="field"><label className="label">Description</label><textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <div className="field"><label className="label">Image URL</label><input className="input" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} /></div>
                <div className="field"><label className="label">…or upload image</label><input type="file" accept="image/*" onChange={upload} /></div>
                {form.image_url && <img src={form.image_url} alt="" style={{ width: 100, height: 100, borderRadius: 10, objectFit: 'cover', marginBottom: 12 }} />}
                <button className="btn btn-primary btn-block" onClick={save}>Save Product</button>
            </Modal>
        </div>
    );
}
