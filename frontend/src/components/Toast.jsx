import { createContext, useContext, useState, useCallback } from 'react';
const ToastContext = createContext(null);
let idc = 0;
export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const push = useCallback((message, type = 'success') => {
        const id = ++idc;
        setToasts((t) => [...t, { id, message, type }]);
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
    }, []);
    const api = { success: (m) => push(m, 'success'), error: (m) => push(m, 'error'), info: (m) => push(m, 'info') };
    return (
        <ToastContext.Provider value={api}>
            {children}
            <div className="toast-wrap">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast ${t.type}`}>
                        {t.type === 'error' ? '⚠️ ' : t.type === 'info' ? 'ℹ️ ' : '✅ '}{t.message}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}
export function useToast() { const c = useContext(ToastContext); if (!c) throw new Error('useToast within ToastProvider'); return c; }
