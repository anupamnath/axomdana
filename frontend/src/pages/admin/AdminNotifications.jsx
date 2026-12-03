import { useEffect, useState } from 'react';
import { adminProAPI } from '../../services/api';
import { useToast } from '../../components/Toast';
import { Spinner, fmtDateTime, Empty } from '../../components/ui';
export default function AdminNotifications() {
    const toast = useToast();
    const [data, setData] = useState({ notifications: [] });
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('');
    const [to, setTo] = useState('');
    const load = () => { setLoading(true); adminProAPI.getNotifications({ status: filter || undefined, limit: 50 }).then((r) => { setData(r.data); setLoading(false); }).catch(() => setLoading(false)); };
    useEffect(load, [filter]);
    const test = async () => { if (!to) return toast.error('Enter an email'); try { const r = await adminProAPI.testEmail(to); toast.success(r.data.message); load(); } catch (e) { toast.error(e.response?.data?.error || 'Test failed'); } };
    return (
        <div>
            <div className="admin-head"><h1>🔔 Notifications</h1>
                <select className="select" style={{ width: 160 }} value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All</option><option value="sent">Sent</option><option value="failed">Failed</option><option value="skipped">Skipped</option></select>
            </div>
            <div className="card" style={{ padding: 18, marginBottom: 20 }}>
                <h3 style={{ marginBottom: 10 }}>📧 Send SMTP Test Email</h3>
                <div className="flex gap-sm"><input className="input" style={{ maxWidth: 320 }} placeholder="you@example.com" value={to} onChange={(e) => setTo(e.target.value)} /><button className="btn btn-primary btn-sm" onClick={test}>Send Test</button></div>
                <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>Configure SMTP in Settings first. Every customer email is logged below.</p>
            </div>
            {loading ? <Spinner /> : data.notifications.length === 0 ? <Empty title="No notifications yet" /> : <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
                <table className="table"><thead><tr><th>Time</th><th>Recipient</th><th>Subject</th><th>Order</th><th>Status</th></tr></thead>
                    <tbody>{data.notifications.map((n) => <tr key={n.id}><td className="muted">{fmtDateTime(n.created_at)}</td><td>{n.recipient}</td><td>{n.subject}</td><td>{n.order_id ? '#' + n.order_id : '—'}</td><td><span className={`status status-${n.status === 'sent' ? 'delivered' : n.status === 'failed' ? 'cancelled' : 'pending'}`}>{n.status}</span>{n.error && <div className="muted" style={{ fontSize: 11 }}>{n.error}</div>}</td></tr>)}</tbody>
                </table>
            </div>}
        </div>
    );
}
