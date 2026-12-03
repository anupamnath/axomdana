import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from './Toast';
import { Price, Rating, priceOf, mrpOf } from './ui';
export default function ProductCard({ p }) {
    const { addToCart } = useCart();
    const { isInWishlist, toggle } = useWishlist();
    const toast = useToast();
    const off = mrpOf(p) > priceOf(p) ? Math.round((1 - priceOf(p) / mrpOf(p)) * 100) : 0;
    const wish = isInWishlist(p.id);
    const add = async () => { try { await addToCart(p.id, 1); toast.success(`${p.name} added to cart`); } catch (e) { toast.error(e.response?.data?.error || 'Please login to add items'); } };
    const wishClick = async () => { const r = await toggle(p.id); if (r === null) toast.error('Please login first'); else toast.info(r ? 'Saved to wishlist' : 'Removed from wishlist'); };
    return (
        <div className="card pcard">
            {off > 0 ? <span className="badge badge-sale">-{off}%</span> : p.is_featured ? <span className="badge badge-hot">HOT</span> : null}
            <button className={`wish ${wish ? 'on' : ''}`} onClick={wishClick} title="Wishlist">{wish ? '♥' : '♡'}</button>
            <Link to={`/product/${p.slug}`} className="imgwrap"><img src={p.image_url} alt={p.name} loading="lazy" /></Link>
            <Link to={`/product/${p.slug}`} className="pname">{p.name}</Link>
            <div className="pcat">{p.category}</div>
            {p.avg_rating != null && <div style={{ marginTop: 4 }}><Rating value={p.avg_rating} count={p.review_count} /></div>}
            <div style={{ margin: '8px 0 12px' }}><Price product={p} /></div>
            <button className="btn btn-primary btn-block btn-sm" onClick={add} disabled={p.stock === 0}>{p.stock === 0 ? 'Out of Stock' : '🛒 Add to Cart'}</button>
        </div>
    );
}
