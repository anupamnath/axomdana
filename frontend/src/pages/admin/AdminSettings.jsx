import { useEffect, useState } from 'react';
import { adminAPI, adminProAPI, uploadAPI } from '../../services/api';
import { useToast } from '../../components/Toast';
import { Spinner, Modal, fmtDate } from '../../components/ui';
const STORE_KEYS = ['store_name', 'store_phone', 'store_email', 'store_address', 'store_url', 'store_hours', 'announcement', 'support_whatsapp', 'facebook_url', 'instagram_url', 'youtube_url'];
const COMMERCE_KEYS = ['gst_number', 'gst_rate', 'shipping_fee', 'free_shipping_threshold', 'min_order_qty'];
const PAY_KEYS = ['upi_id', 'upi_name'];
export default function AdminSettings() {
    const toast = useToast();
    const [s, setS] = useState({});
    const [smtp, setSmtp] = useState({ host: '', port: 587, user: '', pass: '' });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [slides, setSlides] = useState([]);
    const [modal, setModal] = useState(false);
    const [slide, setSlide] = useState({ title: '', subtitle: '', image_url: '', sort_order: 0, is_active: true });
    const [slideId, setSlideId] = useState(null);
    const [testTo, setTestTo] = useState('');
    const loadSlides = () => adminAPI.getHeroSlides().then((r) => setSlides(r.data.slides || [])).catch(() => {});
    useEffect(() => {
        adminAPI.getSettings().then((r) => {
            const obj = {}; (r.data.settings || []).forEach ? (r.data.settings || []).forEach((x) => { obj[x.key] = x.value; }) : Object.assign(obj, r.data.settings || {});
            setS(obj);
            try { const c = JSON.parse(obj.smtp_config || '{}'); setSmtp({ host: c.host || '', port: c.port || 587, user: c.user || '', pass: c.pass || '' }); } catch {}
            setLoading(false);
        }).catch(() => setLoading(false));
        loadSlides();
    }, []);
    const set = (k, v) => setS((p) => ({ ...p, [k]: v }));
    const save = async () => {
        setSaving(true);
        try {
            const keys = [...STORE_KEYS, ...COMMERCE_KEYS, ...PAY_KEYS, 'smtp_from_email'];
            for (const k of keys) { if (s[k] !== undefined) await adminAPI.updateSetting(k, String(s[k])); }
            await adminAPI.updateSetting('smtp_config', JSON.stringify(smtp));
            toast.success('Settings saved');
        } catch (e) { toast.error(e.response?.data?.error || 'Save failed'); }
        setSaving(false);
    };
    const test = async () => { if (!testTo) return toast.error('Enter email'); try { const r = await adminProAPI.testEmail(testTo); toast.success(r.data.message); } catch (e) { toast.error(e.response?.data?.error || 'Failed'); } };
    const openSlide = (sl) => { setSlide(sl ? { ...sl } : { title: '', subtitle: '', image_url: '', sort_order: 0, is_active: true }); setSlideId(sl?.id || null); setModal(true); };
    const saveSlide = async () => { try { if (slideId) await adminAPI.updateHeroSlide(slideId, slide); else await adminAPI.createHeroSlide(slide); toast.success('Saved'); setModal(false); loadSlides(); } catch { toast.error('Failed'); } };
    const delSlide = async (id) => { if (!confirm('Delete slide?')) return; await adminAPI.deleteHeroSlide(id); loadSlides(); };
    const uploadSlide = async (e) => { const f = e.target.files[0]; if (!f) return; const fd = new FormData(); fd.append('image', f); try { const r = await uploadAPI.uploadImage(fd); setSlide((p) => ({ ...p, image_url: r.data.url || r.data.image_url || r.data.imageUrl })); } catch { toast.error('Upload failed'); } };
    if (loading) return <Spinner />;
    const Field = ({ k, label, type = 'text' }) => <div className="field"><label className="label">{label}</label><input className="input" type={type} value={s[k] ?? ''} onChange={(e) => set(k, e.target.value)} /></div>;
    return (
        <div>
            <div className="admin-head"><h1>⚙️ Settings</h1><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save All Settings'}</button></div>
            <div className="card" style={{ padding: 22, marginBottom: 20 }}>
                <h3 style={{ marginBottom: 14 }}>🏬 Store Information</h3>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <Field k="store_name" label="Store Name" /><Field k="store_phone" label="Phone" />
                    <Field k="store_email" label="Email" /><Field k="store_url" label="Store URL" />
                    <Field k="store_hours" label="Business Hours" /><Field k="support_whatsapp" label="WhatsApp (91XXXXXXXXXX)" />
                </div>
                <Field k="store_address" label="Address" />
                <Field k="announcement" label="Announcement Bar Text" />
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}><Field k="facebook_url" label="Facebook URL" /><Field k="instagram_url" label="Instagram URL" /><Field k="youtube_url" label="YouTube URL" /></div>
            </div>
            <div className="card" style={{ padding: 22, marginBottom: 20 }}>
                <h3 style={{ marginBottom: 14 }}>💰 Commerce & Tax</h3>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
                    <Field k="gst_number" label="GSTIN" /><Field k="gst_rate" label="GST Rate % (0 if exempt)" type="number" />
                    <Field k="min_order_qty" label="Min Order Qty (bags)" type="number" />
                    <Field k="shipping_fee" label="Delivery Fee (₹)" type="number" /><Field k="free_shipping_threshold" label="Free Delivery Above (₹)" type="number" />
                </div>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}><Field k="upi_id" label="UPI ID" /><Field k="upi_name" label="UPI Payee Name" /></div>
            </div>
            <div className="card" style={{ padding: 22, marginBottom: 20 }}>
                <h3 style={{ marginBottom: 14 }}>📧 SMTP (Email Notifications)</h3>
                <div className="grid" style={{ gridTemplateColumns: '2fr 1fr' }}>
                    <div className="field"><label className="label">SMTP Host</label><input className="input" value={smtp.host} onChange={(e) => setSmtp({ ...smtp, host: e.target.value })} placeholder="smtp.gmail.com" /></div>
                    <div className="field"><label className="label">Port</label><input className="input" type="number" value={smtp.port} onChange={(e) => setSmtp({ ...smtp, port: e.target.value })} /></div>
                    <div className="field"><label className="label">Username</label><input className="input" value={smtp.user} onChange={(e) => setSmtp({ ...smtp, user: e.target.value })} /></div>
                    <div className="field"><label className="label">Password / App Password</label><input className="input" type="password" value={smtp.pass} onChange={(e) => setSmtp({ ...smtp, pass: e.target.value })} /></div>
                </div>
                <Field k="smtp_from_email" label="From Email" />
                <div className="flex gap-sm center"><input className="input" style={{ maxWidth: 280 }} placeholder="Send test to…" value={testTo} onChange={(e) => setTestTo(e.target.value)} /><button className="btn btn-ghost btn-sm" onClick={test}>Send Test Email</button></div>
                <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>Gmail: use an App Password, port 465. Save settings before testing.</p>
            </div>
            <div className="card" style={{ padding: 22 }}>
                <div className="flex between center" style={{ marginBottom: 14 }}><h3>🖼️ Hero Slides</h3><button className="btn btn-primary btn-sm" onClick={() => openSlide(null)}>+ Add Slide</button></div>
                {slides.length === 0 ? <p className="muted">No slides — homepage uses a default hero.</p> : <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))' }}>
                    {slides.map((sl) => <div className="card" key={sl.id} style={{ overflow: 'hidden' }}><img src={sl.image_url} alt="" style={{ width: '100%', height: 110, objectFit: 'cover' }} /><div style={{ padding: 10 }}><b style={{ fontSize: 14 }}>{sl.title}</b><div className="muted" style={{ fontSize: 12 }}>order {sl.sort_order} · {sl.is_active ? 'active' : 'hidden'}</div><div className="flex gap-sm" style={{ marginTop: 6 }}><button className="btn btn-ghost btn-sm" onClick={() => openSlide(sl)}>Edit</button><button className="btn btn-danger btn-sm" onClick={() => delSlide(sl.id)}>Delete</button></div></div></div>)}
                </div>}
            </div>
            <Modal open={modal} onClose={() => setModal(false)} title={slideId ? 'Edit Slide' : 'Add Slide'}>
                <div className="field"><label className="label">Title</label><input className="input" value={slide.title} onChange={(e) => setSlide({ ...slide, title: e.target.value })} /></div>
                <div className="field"><label className="label">Subtitle</label><input className="input" value={slide.subtitle} onChange={(e) => setSlide({ ...slide, subtitle: e.target.value })} /></div>
                <div className="field"><label className="label">Image URL</label><input className="input" value={slide.image_url} onChange={(e) => setSlide({ ...slide, image_url: e.target.value })} /></div>
                <div className="field"><label className="label">Upload Image</label><input type="file" accept="image/*" onChange={uploadSlide} /></div>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <div className="field"><label className="label">Sort Order</label><input className="input" type="number" value={slide.sort_order} onChange={(e) => setSlide({ ...slide, sort_order: parseInt(e.target.value) || 0 })} /></div>
                    <div className="field"><label className="label">Active</label><label className="chip"><input type="checkbox" checked={slide.is_active} onChange={(e) => setSlide({ ...slide, is_active: e.target.checked })} /> Active</label></div>
                </div>
                <button className="btn btn-primary btn-block" onClick={saveSlide}>Save Slide</button>
            </Modal>
        </div>
    );
}
