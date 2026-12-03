import { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { ordersAPI, addressesAPI, couponsAPI, publicAPI } from '../services/api';
import { useToast } from '../components/Toast';
import { money, Spinner, Empty } from '../components/ui';
export default function CheckoutPage() {
    const { state } = useLocation();
    const buyNow = state?.buyNow;
    const { cart, cartTotal, fetchCart } = useCart();
    const { user } = useAuth();
    const toast = useToast();
    const nav = useNavigate();
    const [settings, setSettings] = useState({});
    const [addresses, setAddresses] = useState([]);
    const [addrId, setAddrId] = useState('');
    const [form, setForm] = useState({ full_name: user?.name || '', phone: user?.phone || '', email: user?.email || '', address_line1: '', city: '', state: 'Assam', pincode: '' });
    const [coupon, setCoupon] = useState(''); const [discount, setDiscount] = useState(0); const [couponMsg, setCouponMsg] = useState('');
    const [placing, setPlacing] = useState(false);
    const [order, setOrder] = useState(null);
    const [txn, setTxn] = useState(''); const [paying, setPaying] = useState(false);
    useEffect(() => {
        publicAPI.getSettings().then((r) => setSettings(r.data.settings || {})).catch(() => {});
        addressesAPI.getAll().then((r) => { const a = r.data.addresses || []; setAddresses(a); const d = a.find((x) => x.is_default); if (d) setAddrId(String(d.id)); }).catch(() => {});
    }, []);
    const price = (it) => parseFloat(it.wholesale_price ?? it.price);
    const subtotal = buyNow ? price(buyNow.product) * buyNow.quantity : cartTotal;
    const shippingFee = parseFloat(settings.shipping_fee || 0);
    const freeAbove = parseFloat(settings.free_shipping_threshold || 0);
    const shipping = (freeAbove > 0 && subtotal - discount >= freeAbove) ? 0 : shippingFee;
    const total = Math.max(0, subtotal - discount + shipping);
    const applyCoupon = async () => {
        try { const r = await couponsAPI.validate(coupon, subtotal); setDiscount(r.data.discount); setCouponMsg(`✅ ${r.data.coupon.code} applied — you save ${money(r.data.discount)}`); }
        catch (e) { setDiscount(0); setCouponMsg('⚠️ ' + (e.response?.data?.error || 'Invalid coupon')); }
    };
    const buildAddress = () => {
        if (addrId) { const a = addresses.find((x) => String(x.id) === addrId); if (a) return { shipping_address: a.address || [a.address_line1, a.address_line2, a.city, a.state, a.pincode].filter(Boolean).join(', '), phone: a.phone || form.phone, email: form.email }; }
        return { shipping_address: [form.address_line1, form.city, form.state, form.pincode].filter(Boolean).join(', '), phone: form.phone, email: form.email };
    };
    const placeOrder = async () => {
        const { shipping_address, phone, email } = buildAddress();
        if (!shipping_address || !phone || !email) return toast.error('Please fill name, phone, email and address');
        setPlacing(true);
        try {
            const payload = { shipping_address, phone, email, coupon_code: discount > 0 ? coupon : undefined };
            const r = buyNow ? await ordersAPI.buyNow({ ...payload, product_id: buyNow.product_id, quantity: buyNow.quantity }) : await ordersAPI.create(payload);
            setOrder(r.data.order); fetchCart(); toast.success('Order placed! Complete payment below.');
        } catch (e) { toast.error(e.response?.data?.error || e.response?.data?.errors?.[0]?.msg || 'Could not place order'); }
        setPlacing(false);
    };
    const confirmPayment = async () => {
        if (!txn.trim()) return toast.error('Enter your UPI transaction ID');
        setPaying(true);
        try { await ordersAPI.updatePayment(order.id, { payment_status: 'paid', upi_transaction_id: txn }); toast.success('Payment confirmed!'); nav(`/orders/${order.id}`); }
        catch (e) { toast.error(e.response?.data?.error || 'Payment update failed'); }
        setPaying(false);
    };
    if (!user) return <div className="container section"><Empty icon="🔒" title="Please login to checkout" /><div className="text-center"><Link to="/login" className="btn btn-primary">Login</Link></div></div>;
    if (!buyNow && cart.length === 0 && !order) return <div className="container section"><Empty icon="🛒" title="Your cart is empty" /><div className="text-center"><Link to="/shop" className="btn btn-primary">Shop Now</Link></div></div>;

    // PAYMENT STEP
    if (order) {
        const upi = settings.upi_id || 'axomdana@upi';
        const upiLink = `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(settings.upi_name || 'Axom Dana')}&am=${order.total}&cu=INR&tn=${encodeURIComponent('Order ' + order.id)}`;
        const qr = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiLink)}`;
        return (
            <div className="section"><div className="container" style={{ maxWidth: 560 }}>
                <div className="card text-center" style={{ padding: 32 }}>
                    <div style={{ fontSize: 44 }}>🎉</div>
                    <h1 style={{ fontSize: 26 }}>Order #{order.id} placed!</h1>
                    <p className="muted">Pay <b className="price" style={{ fontSize: 22 }}>{money(order.total)}</b> via UPI to confirm.</p>
                    <img src={qr} alt="UPI QR" style={{ margin: '16px auto', borderRadius: 12, border: '1px solid var(--line)' }} />
                    <div className="pill" style={{ fontSize: 14 }}>UPI ID: {upi}</div>
                    <div className="field" style={{ marginTop: 20, textAlign: 'left' }}>
                        <label className="label">UPI Transaction ID / UTR (after paying)</label>
                        <input className="input" value={txn} onChange={(e) => setTxn(e.target.value)} placeholder="e.g. 402312345678" />
                    </div>
                    <button className="btn btn-green btn-block" onClick={confirmPayment} disabled={paying}>{paying ? 'Confirming…' : "✅ I've Paid — Confirm"}</button>
                    <Link to={`/orders/${order.id}`} className="btn btn-ghost btn-block btn-sm" style={{ marginTop: 8 }}>Pay later / View order</Link>
                </div>
            </div></div>
        );
    }

    // CHECKOUT FORM
    return (
        <div className="section"><div className="container">
            <h1 style={{ fontSize: 30, marginBottom: 20 }}>Checkout</h1>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 24 }} className="cart-grid">
                <div>
                    <div className="card" style={{ padding: 22, marginBottom: 16 }}>
                        <h3 style={{ marginBottom: 14 }}>📍 Delivery Address</h3>
                        {addresses.length > 0 && <div className="col gap-sm" style={{ marginBottom: 14 }}>
                            {addresses.map((a) => (
                                <label key={a.id} className="card" style={{ padding: 12, display: 'flex', gap: 10, cursor: 'pointer', background: addrId === String(a.id) ? 'var(--peach)' : '#fff' }}>
                                    <input type="radio" name="addr" checked={addrId === String(a.id)} onChange={() => { setAddrId(String(a.id)); setForm((f) => ({ ...f, phone: a.phone || f.phone })); }} />
                                    <span><b>{a.label || a.full_name}</b> {a.is_default && <span className="tag">Default</span>}<br /><span className="muted" style={{ fontSize: 13 }}>{a.address || [a.address_line1, a.city, a.state, a.pincode].filter(Boolean).join(', ')}</span></span>
                                </label>
                            ))}
                            <label className="chip" style={{ width: 'fit-content' }}><input type="radio" name="addr" checked={!addrId} onChange={() => setAddrId('')} /> Use a new address</label>
                        </div>}
                        {!addrId && <div>
                            <div className="field"><label className="label">Full Name</label><input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
                            <div className="field"><label className="label">Address</label><textarea className="textarea" value={form.address_line1} onChange={(e) => setForm({ ...form, address_line1: e.target.value })} placeholder="House, street, village, landmark" /></div>
                            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
                                <div className="field"><label className="label">City</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                                <div className="field"><label className="label">State</label><input className="input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
                                <div className="field"><label className="label">PIN</label><input className="input" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} /></div>
                            </div>
                        </div>}
                        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                            <div className="field"><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10-digit mobile" /></div>
                            <div className="field"><label className="label">Email (for invoice)</label><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                        </div>
                    </div>
                    <div className="card" style={{ padding: 22 }}>
                        <h3 style={{ marginBottom: 14 }}>🎟️ Coupon</h3>
                        <div className="flex gap"><input className="input" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="Enter code e.g. WELCOME5" /><button className="btn btn-ghost" onClick={applyCoupon}>Apply</button></div>
                        {couponMsg && <div style={{ marginTop: 8, fontWeight: 700, fontSize: 13, color: discount > 0 ? 'var(--green)' : 'var(--red)' }}>{couponMsg}</div>}
                    </div>
                </div>
                <div className="card" style={{ padding: 22, height: 'fit-content' }}>
                    <h3 style={{ marginBottom: 14 }}>Order Summary</h3>
                    {(buyNow ? [{ name: buyNow.product.name, quantity: buyNow.quantity, p: price(buyNow.product) }] : cart.map((it) => ({ name: it.name, quantity: it.quantity, p: price(it) }))).map((it, i) => (
                        <div key={i} className="flex between" style={{ fontSize: 13, marginBottom: 6 }}><span className="muted">{it.name} × {it.quantity}</span><b>{money(it.p * it.quantity)}</b></div>
                    ))}
                    <div className="divider" />
                    <div className="flex between" style={{ marginBottom: 6 }}><span className="muted">Subtotal</span><b>{money(subtotal)}</b></div>
                    {discount > 0 && <div className="flex between" style={{ marginBottom: 6, color: 'var(--green)' }}><span>Discount</span><b>− {money(discount)}</b></div>}
                    <div className="flex between" style={{ marginBottom: 6 }}><span className="muted">Delivery</span><b>{shipping === 0 ? 'FREE' : money(shipping)}</b></div>
                    <div className="divider" />
                    <div className="flex between" style={{ fontSize: 18, fontWeight: 800 }}><span>Total</span><span className="price">{money(total)}</span></div>
                    <button className="btn btn-primary btn-block" style={{ marginTop: 18 }} onClick={placeOrder} disabled={placing}>{placing ? 'Placing…' : 'Place Order →'}</button>
                    <p className="muted text-center" style={{ fontSize: 12, marginTop: 10 }}>🔒 Pay securely via UPI after placing</p>
                </div>
            </div>
        </div></div>
    );
}
