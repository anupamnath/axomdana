import { useEffect, useState } from 'react';
import { adminAPI } from '../../services/api';
import { useToast } from '../../components/Toast';
import { Spinner, Rating, fmtDate, Empty } from '../../components/ui';
export default function AdminReviews() {
    const toast = useToast();
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('pending');
    const load = () => { setLoading(true); adminAPI.getReviews({ status: filter || undefined, limit: 100 }).then((r) => { setReviews(r.data.reviews || []); setLoading(false); }).catch(() => setLoading(false)); };
    useEffect(load, [filter]);
    const approve = async (id) => { try { await adminAPI.approveReview(id); toast.success('Approved'); load(); } catch { toast.error('Failed'); } };
    const reject = async (id) => { const reason = prompt('Rejection reason (optional)') || ''; try { await adminAPI.rejectReview(id, reason); toast.success('Rejected'); load(); } catch { toast.error('Failed'); } };
    const del = async (id) => { if (!confirm('Delete review?')) return; try { await adminAPI.deleteReview(id); load(); } catch { toast.error('Failed'); } };
    return (
        <div>
            <div className="admin-head"><h1>⭐ Reviews</h1>
                <select className="select" style={{ width: 180 }} value={filter} onChange={(e) => setFilter(e.target.value)}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="">All</option></select>
            </div>
            {loading ? <Spinner /> : reviews.length === 0 ? <Empty title="No reviews" /> : <div className="col gap">
                {reviews.map((r) => (
                    <div className="card" key={r.id} style={{ padding: 18 }}>
                        <div className="flex between center wrap gap">
                            <div><b>{r.product_name || 'Product'}</b> <span className="muted">by {r.user_name || 'Customer'}</span><div><Rating value={r.rating} /></div></div>
                            <span className={`status status-${r.is_approved ? 'delivered' : r.is_rejected ? 'cancelled' : 'pending'}`}>{r.is_approved ? 'approved' : r.is_rejected ? 'rejected' : 'pending'}</span>
                        </div>
                        {r.title && <div style={{ fontWeight: 800, marginTop: 8 }}>{r.title}</div>}
                        <p style={{ margin: '6px 0' }}>{r.body}</p>
                        <div className="flex between center"><span className="muted" style={{ fontSize: 12 }}>{fmtDate(r.created_at)}</span>
                            <div className="flex gap-sm">{!r.is_approved && <button className="btn btn-green btn-sm" onClick={() => approve(r.id)}>Approve</button>}{!r.is_rejected && <button className="btn btn-outline btn-sm" onClick={() => reject(r.id)}>Reject</button>}<button className="btn btn-danger btn-sm" onClick={() => del(r.id)}>Delete</button></div>
                        </div>
                    </div>
                ))}
            </div>}
        </div>
    );
}
