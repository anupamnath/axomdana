import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { QtyPicker, money, Empty } from '../components/ui';
export default function CartPage() {
    const { cart, cartTotal, cartCount, updateQuantity, removeFromCart } = useCart();
    const { user } = useAuth();
    const nav = useNavigate();
    const price = (it) => parseFloat(it.wholesale_price ?? it.price);
    const minQty = 5;
    if (!user) return <div className="container section"><Empty icon="🔒" title="Please login" sub="Login to view your cart." /><div className="text-center"><Link to="/login" className="btn btn-primary">Login</Link></div></div>;
    if (cart.length === 0) return <div className="container section"><Empty icon="🛒" title="Your cart is empty" sub="Discover farm-fresh feed for your animals." /><div className="text-center"><Link to="/shop" className="btn btn-primary">Start Shopping</Link></div></div>;
    return (
        <div className="section"><div className="container">
            <h1 style={{ fontSize: 30, marginBottom: 20 }}>Your Cart ({cartCount} bags)</h1>
            {cartCount < minQty && <div className="card" style={{ padding: 14, background: '#FEF3C7', border: '1px solid #FCD34D', marginBottom: 16, fontWeight: 700 }}>⚠️ Minimum order is {minQty} bags total. Add {minQty - cartCount} more to checkout.</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }} className="cart-grid">
                <div className="card" style={{ padding: 8 }}>
                    <table className="table"><tbody>
                        {cart.map((it) => (
                            <tr key={it.id}>
                                <td><div className="flex gap center"><img src={it.image_url} alt={it.name} style={{ width: 60, height: 60, borderRadius: 10, objectFit: 'cover' }} /><div><Link to={`/product/${it.slug}`} style={{ fontWeight: 800 }}>{it.name}</Link><div className="muted" style={{ fontSize: 13 }}>{money(price(it))} / bag</div></div></div></td>
                                <td><QtyPicker value={it.quantity} onChange={(q) => updateQuantity(it.id, q)} max={it.stock || 999} /></td>
                                <td style={{ fontWeight: 800 }}>{money(price(it) * it.quantity)}</td>
                                <td><button className="btn btn-danger btn-sm" onClick={() => removeFromCart(it.id)}>✕</button></td>
                            </tr>
                        ))}
                    </tbody></table>
                </div>
                <div className="card" style={{ padding: 22, height: 'fit-content' }}>
                    <h3 style={{ marginBottom: 16 }}>Order Summary</h3>
                    <div className="flex between" style={{ marginBottom: 8 }}><span className="muted">Subtotal</span><b>{money(cartTotal)}</b></div>
                    <div className="flex between" style={{ marginBottom: 8 }}><span className="muted">Delivery</span><span className="muted">Calculated at checkout</span></div>
                    <div className="divider" />
                    <div className="flex between" style={{ fontSize: 18, fontWeight: 800 }}><span>Total</span><span className="price">{money(cartTotal)}</span></div>
                    <button className="btn btn-primary btn-block" style={{ marginTop: 18 }} disabled={cartCount < minQty} onClick={() => nav('/checkout')}>Proceed to Checkout →</button>
                    <Link to="/shop" className="btn btn-ghost btn-block btn-sm" style={{ marginTop: 8 }}>Continue Shopping</Link>
                </div>
            </div>
        </div></div>
    );
}
