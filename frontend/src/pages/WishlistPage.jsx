import { Link } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import { Empty, Spinner } from '../components/ui';
export default function WishlistPage() {
    const { items, loading } = useWishlist();
    const { user } = useAuth();
    if (!user) return <div className="container section"><Empty icon="🔒" title="Please login" /><div className="text-center"><Link to="/login" className="btn btn-primary">Login</Link></div></div>;
    return (
        <div className="section"><div className="container">
            <h1 style={{ fontSize: 30, marginBottom: 20 }}>♥ My Wishlist ({items.length})</h1>
            {loading ? <Spinner /> : items.length === 0 ? <Empty icon="♡" title="No saved items" sub="Tap the heart on any product to save it." /> :
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))' }}>
                    {items.map((it) => <ProductCard key={it.id} p={{ ...it, id: it.product_id }} />)}
                </div>}
        </div></div>
    );
}
