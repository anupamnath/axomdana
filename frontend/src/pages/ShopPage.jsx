import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { productsAPI } from '../services/api';
import ProductCard from '../components/ProductCard';
import { Spinner, Empty, priceOf } from '../components/ui';
export default function ShopPage() {
    const [params, setParams] = useSearchParams();
    const q = params.get('q') || '';
    const category = params.get('category') || '';
    const page = parseInt(params.get('page') || '1');
    const [data, setData] = useState({ products: [], pagination: {} });
    const [cats, setCats] = useState([]);
    const [sort, setSort] = useState('featured');
    const [pmin, setPmin] = useState(''); const [pmax, setPmax] = useState('');
    const [loading, setLoading] = useState(true);
    useEffect(() => { productsAPI.getCategories().then((r) => setCats((r.data.categories || []).map((c) => typeof c === 'string' ? c : c.name))).catch(() => {}); }, []);
    useEffect(() => {
        setLoading(true);
        productsAPI.getAll({ search: q || undefined, category: category || undefined, page, limit: 12 })
            .then((r) => { setData(r.data); setLoading(false); }).catch(() => setLoading(false));
    }, [q, category, page]);
    let items = [...data.products];
    if (pmin) items = items.filter((p) => priceOf(p) >= parseFloat(pmin));
    if (pmax) items = items.filter((p) => priceOf(p) <= parseFloat(pmax));
    if (sort === 'price-asc') items.sort((a, b) => priceOf(a) - priceOf(b));
    else if (sort === 'price-desc') items.sort((a, b) => priceOf(b) - priceOf(a));
    else if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
    const setParam = (k, v) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); if (k !== 'page') p.delete('page'); setParams(p); };
    const totalPages = data.pagination.totalPages || 1;
    return (
        <div className="section"><div className="container">
            <div className="flex between center wrap gap" style={{ marginBottom: 20 }}>
                <div><h1 style={{ fontSize: 30 }}>{category || (q ? `Search: “${q}”` : 'All Products')}</h1><span className="muted">{data.pagination.total || 0} products</span></div>
                <select className="select" style={{ width: 200 }} value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option value="featured">Sort: Featured</option><option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option><option value="name">Name A–Z</option>
                </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 24 }} className="shop-grid">
                <aside>
                    <div className="card" style={{ padding: 18, marginBottom: 16 }}>
                        <h3 style={{ fontSize: 17, marginBottom: 12 }}>Categories</h3>
                        <div className="col gap-sm">
                            <button className={'chip' + (!category ? ' on' : '')} onClick={() => setParam('category', '')}>All</button>
                            {cats.map((c) => <button key={c} className={'chip' + (category === c ? ' on' : '')} onClick={() => setParam('category', c)}>{c}</button>)}
                        </div>
                    </div>
                    <div className="card" style={{ padding: 18 }}>
                        <h3 style={{ fontSize: 17, marginBottom: 12 }}>Price (₹)</h3>
                        <div className="flex gap-sm"><input className="input" placeholder="Min" value={pmin} onChange={(e) => setPmin(e.target.value)} /><input className="input" placeholder="Max" value={pmax} onChange={(e) => setPmax(e.target.value)} /></div>
                    </div>
                </aside>
                <div>
                    {loading ? <Spinner /> : items.length === 0 ? <Empty icon="🔍" title="No products found" sub="Try a different category or search." /> :
                        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))' }}>{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
                    {totalPages > 1 && <div className="flex center gap" style={{ justifyContent: 'center', marginTop: 28 }}>
                        <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setParam('page', String(page - 1))}>← Prev</button>
                        <span className="muted">Page {page} of {totalPages}</span>
                        <button className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => setParam('page', String(page + 1))}>Next →</button>
                    </div>}
                </div>
            </div>
        </div></div>
    );
}
