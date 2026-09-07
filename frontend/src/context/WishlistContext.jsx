import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { wishlistAPI } from '../services/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
    const { user } = useAuth();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);

    const refresh = useCallback(async () => {
        if (!user) {
            setItems([]);
            return;
        }
        setLoading(true);
        try {
            const res = await wishlistAPI.get();
            const data = res.data.wishlist || res.data.items || [];
            setItems(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error('Fetch wishlist error:', err);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    const isInWishlist = useCallback((productId) => {
        return items.some((item) => String(item.product_id) === String(productId));
    }, [items]);

    const toggle = useCallback(
        async (productId) => {
            if (!user) return false;
            const present = isInWishlist(productId);
            try {
                if (present) {
                    await wishlistAPI.remove(productId);
                } else {
                    await wishlistAPI.add(productId);
                }
                await refresh();
                return !present;
            } catch (err) {
                console.error('Toggle wishlist error:', err);
                return null;
            }
        },
        [user, isInWishlist, refresh]
    );

    return (
        <WishlistContext.Provider value={{ items, loading, refresh, isInWishlist, toggle }}>
            {children}
        </WishlistContext.Provider>
    );
}

export function useWishlist() {
    const ctx = useContext(WishlistContext);
    if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
    return ctx;
}
