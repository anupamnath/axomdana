import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { QtyPicker, money, Empty } from './ui';
export default function CartDrawer({ open, onClose }) {
    const { cart, cartTotal, cartCount, updateQuantity, removeFromCart } = useCart();
    const nav = useNavigate();
    if (!open) return null;
    const price = (it) => parseFloat(it.wholesale_price ?? it.price);
    return (
        <>
            <div className="overlay" style={{ justifyContent: 'flex-end', padding: 0 }} onClick={onClose}>
                <div className="drawer" onClick={(e) => e.stopPropagation()}>
                    <div className="drawer-head"><h3>🛒 Your Cart ({cartCount})</h3><button className="icon-btn" onClick={onClose}>✕</button></div>
                    <div className="drawer-body">
                        {cart.length === 0 ? <Empty icon="🛒" title="Your cart is empty" sub="Add some farm-fresh feed!" /> :
                            cart.map((it) => (
                                <div key={it.id} className="flex gap" style={{ marginBottom: 16 }}>
                                    <img src={it.image_url} alt={it.name} style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover' }} />
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 800, fontSize: 14 }}>{it.name}</div>
                                        <div className="muted" style={{ fontSize: 13 }}>{money(price(it))} × {it.quantity}</div>
                                        <div className="flex between center" style={{ marginTop: 6 }}>
                                            <QtyPicker value={it.quantity} onChange={(q) => updateQuantity(it.id, q)} max={it.stock || 999} />
                                            <button className="btn btn-danger btn-sm" onClick={() => removeFromCart(it.id)}>Remove</button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                    </div>
                    {cart.length > 0 && (
                        <div className="drawer-foot">
                            <div className="flex between" style={{ fontWeight: 800, marginBottom: 12 }}><span>Subtotal</span><span className="price">{money(cartTotal)}</span></div>
                            <button className="btn btn-primary btn-block" onClick={() => { onClose(); nav('/checkout'); }}>Proceed to Checkout →</button>
                            <button className="btn btn-ghost btn-block btn-sm" style={{ marginTop: 8 }} onClick={() => { onClose(); nav('/cart'); }}>View Full Cart</button>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
