import { useEffect, useState } from 'react';
import { adminAPI, adminProAPI } from '../../services/api';
import { useToast } from '../../components/Toast';
import { Modal, Spinner, money, fmtDate, downloadBlob, StatusBadge, Empty } from '../../components/ui';
export default function AdminCustomers() {
    const toast = useToast();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [q, setQ] = useState('');
    const [sel, setSel] = useState(null);
    const [note, setNote] = useState('');
    const load = () => { setLoading(true); adminAPI.getUsers({ limit: 200 }).then((r) => { setUsers(r.data.users || []); setLoading(false); }).catch(() => setLoading(false)); };
    useEffect(load, []);
    const open = async (u) => { try { const r = await adminProAPI.getCustomer(u.id); setSel(r.data); } catch { toast.error('Failed to load'); } };
    const addNote = async () => { if (!note.trim()) return; try { await adminProAPI.addCustomerNote(sel.customer.id, note); setNote(''); const r = await adminProAPI.getCustomer(sel.customer.id); setSel(r.data); toast.success('Note added'); } catch { toast.error('Failed'); } };
    const delNote = async (id) => { await adminProAPI.deleteNote(id); const r = await adminProAPI.getCustomer(sel.customer.id); setSel(r.data); };
    const exportCsv = async () => { try { const r = await adminProAPI.exportCustomers(); downloadBlob(r.data, 'customers.csv'); } catch { toast.error('Failed'); } };
    const list = users.filter((u) => !q || (u.name || '').toLowerCase().includes(q.toLowerCase()) || (u.email || '').toLowerCase().includes(q.toLowerCase()));
    if (loading) return <Spinner />;
    return (
        <div>
            <div className="admin-head"><h1>👥 Customers</h1><div className="flex gap-sm"><input className="input" style={{ width: 220 }} placeholder="Search name / email" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn btn-outline btn-sm" onClick={exportCsv}>⬇️ Export CSV</button></div></div>
            {list.length === 0 ? <Empty title="No customers" /> : <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
                <table className="table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Role</th><th></th></tr></thead>
                    <tbody>{list.map((u) => <tr key={u.id}><td style={{ fontWeight: 800 }}>{u.name}</td><td>{u.email}</td><td>{u.phone || '—'}</td><td className="muted">{fmtDate(u.created_at)}</td><td>{u.is_admin ? '👑 Admin' : 'Customer'}</td><td><button className="btn btn-ghost btn-sm" onClick={() => open(u)}>View</button></td></tr>)}</tbody>
                </table>
            </div>}
            <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? sel.customer.name : ''} wide>
                {sel && <div>
                    <div className="muted" style={{ marginBottom: 14 }}>{sel.customer.email} · {sel.customer.phone || 'no phone'} · joined {fmtDate(sel.customer.created_at)}</div>
                    <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
                        <div className="stat-card"><div className="v">{money(sel.stats.lifetime_value)}</div><div className="l">Lifetime Value</div></div>
                        <div className="stat-card"><div className="v">{sel.stats.orders}</div><div className="l">Orders</div></div>
                        <div className="stat-card"><div className="v">{money(sel.stats.avg_order)}</div><div className="l">Avg Order</div></div>
                        <div className="stat-card"><div className="v" style={{ fontSize: 16 }}>{fmtDate(sel.stats.last_order)}</div><div className="l">Last Order</div></div>
                    </div>
                    <h4 style={{ margin: '16px 0 8px' }}>📝 Notes (CRM)</h4>
                    <div className="flex gap-sm" style={{ marginBottom: 10 }}><input className="input" placeholder="Add a note about this customer…" value={note} onChange={(e) => setNote(e.target.value)} /><button className="btn btn-primary btn-sm" onClick={addNote}>Add</button></div>
                    {sel.notes.length === 0 ? <p className="muted">No notes yet.</p> : <div className="col gap-sm">{sel.notes.map((n) => <div key={n.id} className="card" style={{ padding: 10, fontSize: 13 }}><div className="flex between"><span>{n.note}</span><button className="btn btn-danger btn-sm" onClick={() => delNote(n.id)}>✕</button></div><div className="muted" style={{ fontSize: 11 }}>{n.created_by} · {fmtDate(n.created_at)}</div></div>)}</div>}
                    <h4 style={{ margin: '16px 0 8px' }}>Recent Orders</h4>
                    {sel.orders.length === 0 ? <p className="muted">No orders.</p> : <table className="table"><tbody>{sel.orders.map((o) => <tr key={o.id}><td>#{o.id}</td><td><StatusBadge status={o.status} /></td><td>{money(o.total)}</td><td className="muted">{fmtDate(o.created_at)}</td></tr>)}</tbody></table>}
                </div>}
            </Modal>
        </div>
    );
}
