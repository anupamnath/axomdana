import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
export default function Layout() {
    const { pathname } = useLocation();
    useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
    return (<><Navbar /><main style={{ minHeight: '60vh' }}><Outlet /></main><Footer /></>);
}
