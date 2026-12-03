import { useEffect, useState } from 'react';
import { adminProAPI } from '../../services/api';
import { useToast } from '../../components/Toast';
import { Modal, Spinner, money, fmtDate, Empty } from '../../components/ui';
const BLANK = { code: '', description: '', type: 'percent', value: 5, min_order: 0, max_discount: '', usage_limit: '', expires_at: '', is_active: true };
export default function AdminCoupons() {
    const toast = useToast();
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);
    const [form, setForm] = useState(BLANK);
    const [editId, setEditId] = useState(null);
    const load = () => { setLoading(true); adminProAPI.getCoupons().then((r) => { setCoupons(r.data.coupons || []); setLoading(false); }).catch(() => setLoading(false)); };
    useEffect(load, []);
    const open = (c) => { setForm(c ? { ...BLANK, ...c, max_discount: c.max_discount ?? '', usage_limit: c.usage_limit ?? '', expires_at: c.expires_at ? c.expires_at.slice(0, 10) : '' } : BLANK); setEditId(c?.id || null); setModal(true); };
    const save = async () => {
        const payload = { ...form, value: parseFloat(form.value), min_order: parseFloat(form.min_order) || 0, max_discount: form.max_discount ? parseFloat(form.max_discount) : null, usage_limit: form.usage_limit ? parseInt(form.usage_limit) : null, expires_at: form.expires_at || null };
        try { if (editId) await adminProAPI.updateCoupon(editId, payload); else await adminProAPI.createCoupon(payload); toast.success('Saved'); setModal(false); load(); }
        catch (e) { toast.error(e.response?.data?.error || e.response?.data?.errors?.[0]?.msg || 'Failed'); }
    };
    const del = async (id) => { if (!confirm('Delete coupon?')) return; try { await adminProAPI.deleteCoupon(id); load(); } catch { toast.error('Failed'); } };
    if (loading) return <Spinner />;
    return (
        <div>
            <div className="admin-head"><h1>🎟️ Coupons</h1><button className="btn btn-primary btn-sm" onClick={() => open(null)}>+ Add Coupon</button></div>
            {coupons.length === 0 ? <Empty title="No coupons" /> : <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
                <table className="table"><thead><tr><th>Code</th><th>Discount</th><th>Min Order</th><th>Used</th><th>Expires</th><th>Active</th><th></th></tr></thead>
                    <tbody>{coupons.map((c) => <tr key={c.id}><td style={{ fontWeight: 800 }}>{c.code}</td><td>{c.type === 'percent' ? c.value + '%' : money(c.value)}{c.max_discount ? ` (max ${money(c.max_discount)})` : ''}</td><td>{money(c.min_order)}</td><td>{c.used_count}{c.usage_limit ? '/' + c.usage_limit : ''}</td><td className="muted">{c.expires_at ? fmtDate(c.expires_at) : '—'}</td><td>{c.is_active ? '✅' : '⛔'}</td><td><button className="btn btn-ghost btn-sm" onClick={() => open(c)}>Edit</button> <button className="btn btn-danger btn-sm" onClick={() => del(c.id)}>Delete</button></td></tr>)}</tbody>
                </table>
            </div>}
            <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Edit Coupon' : 'Add Coupon'}>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <div className="field"><label className="label">Code</label><input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} disabled={!!editId} /></div>
                    <div className="field"><label className="label">Type</label><select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="percent">Percent (%)</option><option value="fixed">Fixed (₹)</option></select></div>
                    <div className="field"><label className="label">Value</label><input className="input" type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></div>
                    <div className="field"><label className="label">Min Order (₹)</label><input className="input" type="number" value={form.min_order} onChange={(e) => setForm({ ...form, min_order: e.target.value })} /></div>
                    <div className="field"><label className="label">Max Discount (₹)</label><input className="input" type="number" value={form.max_discount} onChange={(e) => setForm({ ...form, max_discount: e.target.value })} /></div>
                    <div className="field"><label className="label">Usage Limit</label><input className="input" type="number" value={form.usage_limit} onChange={(e) => setForm({ ...form, usage_limit: e.target.value })} /></div>
                    <div className="field"><label className="label">Expires</label><input className="input" type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} /></div>
                    <div className="field"><label className="label">Active</label><label className="chip"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active</label></div>
                </div>
                <div className="field"><label className="label">Description</label><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <button className="btn btn-primary btn-block" onClick={save}>Save Coupon</button>
            </Modal>
        </div>
    );
}
