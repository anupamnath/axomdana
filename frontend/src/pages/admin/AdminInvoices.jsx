import { useEffect, useState } from 'react';
import { adminProAPI } from '../../services/api';
import { useToast } from '../../components/Toast';
import { Spinner, money, fmtDate, downloadBlob, StatusBadge, Empty } from '../../components/ui';
export default function AdminInvoices() {
    const toast = useToast();
    const [data, setData] = useState({ invoices: [], summary: {}, pagination: {} });
    const [loading, setLoading] = useState(true);
    const [q, setQ] = useState('');
    const load = () => { setLoading(true); adminProAPI.getInvoices({ search: q || undefined, limit: 50 }).then((r) => { setData(r.data); setLoading(false); }).catch(() => setLoading(false)); };
    useEffect(load, []);
    const dl = async (o) => { try { const r = await adminProAPI.downloadInvoice(o.id); downloadBlob(r.data, `invoice-${o.invoice_number || o.id}.pdf`); } catch { toast.error('Failed'); } };
    const email = async (o) => { try { const r = await adminProAPI.sendInvoice(o.id); toast.success(r.data.message); } catch (e) { toast.error(e.response?.data?.error || 'Failed'); } };
    const exportCsv = async () => { try { const r = await adminProAPI.exportOrders(); downloadBlob(r.data, 'orders.csv'); } catch { toast.error('Failed'); } };
    return (
        <div>
            <div className="admin-head"><h1>📄 Invoices</h1><div className="flex gap-sm"><input className="input" style={{ width: 220 }} placeholder="Search invoice / customer" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} /><button className="btn btn-ghost btn-sm" onClick={load}>Search</button><button className="btn btn-outline btn-sm" onClick={exportCsv}>⬇️ Export CSV</button></div></div>
            <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(2,1fr)' }}>
                <div className="stat-card"><div className="v">{money(data.summary.billed)}</div><div className="l">Total Billed</div></div>
                <div className="stat-card"><div className="v">{money(data.summary.gst)}</div><div className="l">Total GST Collected</div></div>
            </div>
            {loading ? <Spinner /> : data.invoices.length === 0 ? <Empty title="No invoices" /> : <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
                <table className="table"><thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Total</th><th>GST</th><th>Payment</th><th>Status</th><th></th></tr></thead>
                    <tbody>{data.invoices.map((o) => <tr key={o.id}><td style={{ fontWeight: 800 }}>{o.invoice_number || '#' + o.id}</td><td>{o.user_name}</td><td className="muted">{fmtDate(o.created_at)}</td><td>{money(o.total)}</td><td>{money(o.gst_amount)}</td><td><span className={`status status-${o.payment_status === 'paid' ? 'delivered' : 'pending'}`}>{o.payment_status}</span></td><td><StatusBadge status={o.status} /></td><td><button className="btn btn-ghost btn-sm" onClick={() => dl(o)}>⬇️</button> <button className="btn btn-outline btn-sm" onClick={() => email(o)}>📧</button></td></tr>)}</tbody>
                </table>
            </div>}
        </div>
    );
}
