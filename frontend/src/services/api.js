import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Attach token to requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle 401 responses
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

// Auth
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    getMe: () => api.get('/auth/me'),
    updateProfile: (data) => api.put('/auth/profile', data),
};

// Products
export const productsAPI = {
    getAll: (params) => api.get('/products', { params }),
    getBySlug: (slug) => api.get(`/products/${slug}`),
    getCategories: () => api.get('/products/categories'),
};

// Cart
export const cartAPI = {
    get: () => api.get('/cart'),
    add: (data) => api.post('/cart', data),
    update: (id, data) => api.put(`/cart/${id}`, data),
    remove: (id) => api.delete(`/cart/${id}`),
};

// Orders
export const ordersAPI = {
    getAll: (params) => api.get('/orders', { params }),
    getById: (id) => api.get(`/orders/${id}`),
    create: (data) => api.post('/orders', data),
    buyNow: (data) => api.post('/orders/buy-now', data),
    updatePayment: (id, data) => api.put(`/orders/${id}/payment`, data),
    getInvoice: (id) => api.get(`/orders/${id}/invoice`, { responseType: 'blob' }),
    getTracking: (id) => api.get(`/orders/${id}/tracking`),
    cancel: (id, reason) => api.post(`/orders/${id}/cancel`, { reason }),
};

// Reviews (verified-buyer product reviews with star ratings)
export const reviewsAPI = {
    getByProduct: (productId, params) =>
        api.get(`/reviews/product/${productId}`, { params }),
    getEligibility: (productId) => api.get(`/reviews/eligibility/${productId}`),
    submit: (data) => api.post('/reviews', data),
    helpful: (id) => api.post(`/reviews/${id}/helpful`),
    delete: (id) => api.delete(`/reviews/${id}`),
};

// Delivery Images (customer-shared delivery proof photos)
export const deliveryImagesAPI = {
    list: (params) => api.get('/delivery-images', { params }),
    submit: (data) => api.post('/delivery-images', data),
    delete: (id) => api.delete(`/delivery-images/${id}`),
};

// Wishlist (saved products)
export const wishlistAPI = {
    get: () => api.get('/wishlist'),
    add: (productId) => api.post('/wishlist', { product_id: productId }),
    remove: (productId) => api.delete(`/wishlist/${productId}`),
};

// Address book (saved shipping addresses)
export const addressesAPI = {
    getAll: () => api.get('/addresses'),
    create: (data) => api.post('/addresses', data),
    update: (id, data) => api.put(`/addresses/${id}`, data),
    remove: (id) => api.delete(`/addresses/${id}`),
    setDefault: (id) => api.put(`/addresses/${id}/default`),
};

// Upload
export const uploadAPI = {
    uploadImage: (formData) =>
        api.post('/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }),
};

// Admin
export const adminAPI = {
    // Dashboard
    getDashboard: () => api.get('/admin/dashboard'),

    // Products
    getProducts: (params) => api.get('/admin/products', { params }),
    createProduct: (data) => api.post('/admin/products', data),
    updateProduct: (id, data) => api.put(`/admin/products/${id}`, data),
    deleteProduct: (id) => api.delete(`/admin/products/${id}`),

    // Categories
    getCategories: () => api.get('/admin/categories'),
    createCategory: (data) => api.post('/admin/categories', data),
    updateCategory: (id, data) => api.put(`/admin/categories/${id}`, data),
    deleteCategory: (id) => api.delete(`/admin/categories/${id}`),

    // Users
    getUsers: (params) => api.get('/admin/users', { params }),
    getUser: (id) => api.get(`/admin/users/${id}`),
    updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
    deleteUser: (id) => api.delete(`/admin/users/${id}`),

    // Orders
    getOrders: (params) => api.get('/admin/orders', { params }),
    getOrder: (id) => api.get(`/admin/orders/${id}`),
    updateOrderStatus: (id, data) => api.put(`/admin/orders/${id}/status`, typeof data === 'string' ? { status: data } : data),
    updateOrderRemarks: (id, remarks) => api.put(`/admin/orders/${id}/remarks`, { remarks }),
    deleteOrder: (id) => api.delete(`/admin/orders/${id}`),
    sendOrderConfirmation: (id) => api.post(`/admin/orders/${id}/send-confirmation`),
    sendOrderStatusUpdate: (id) => api.post(`/admin/orders/${id}/send-status-update`),

    // Reviews moderation
    getReviews: (params) => api.get('/admin/reviews', { params }),
    approveReview: (id) => api.put(`/admin/reviews/${id}/approve`),
    rejectReview: (id, reason) =>
        api.put(`/admin/reviews/${id}/reject`, { reason }),
    deleteReview: (id) => api.delete(`/admin/reviews/${id}`),

    // Delivery images moderation
    getDeliveryImages: (params) => api.get('/admin/delivery-images', { params }),
    toggleFeaturedDeliveryImage: (id) =>
        api.put(`/admin/delivery-images/${id}/feature`),
    deleteDeliveryImage: (id) => api.delete(`/admin/delivery-images/${id}`),

    // Hero Slides
    getHeroSlides: () => api.get('/admin/hero-slides'),
    createHeroSlide: (data) => api.post('/admin/hero-slides', data),
    updateHeroSlide: (id, data) => api.put(`/admin/hero-slides/${id}`, data),
    deleteHeroSlide: (id) => api.delete(`/admin/hero-slides/${id}`),

    // Settings
    getSettings: () => api.get('/admin/settings'),
    updateSetting: (key, value) => api.put(`/admin/settings/${key}`, { value }),
};

// Public - Hero slides and settings for landing page
export const publicAPI = {
    getHeroSlides: () => api.get('/hero-slides'),
    getSettings: () => api.get('/settings/public'),
    getPaymentSettings: () => api.get('/settings/public'),
};


// Coupons (storefront)
export const couponsAPI = {
    validate: (code, subtotal) => api.post('/coupons/validate', { code, subtotal }),
    active: () => api.get('/coupons/active'),
};

// Public order tracking
export const trackAPI = {
    track: (id, phone) => api.get(`/track/${id}`, { params: { phone } }),
};

// Admin — Pro features (delivery ops, invoices, coupons, notifications, CRM, analytics)
export const adminProAPI = {
    analytics: () => api.get('/admin/analytics'),
    // Deliveries
    getDeliveries: (params) => api.get('/admin/deliveries', { params }),
    updateDelivery: (id, data) => api.put(`/admin/orders/${id}/delivery`, data),
    getOrderEvents: (id) => api.get(`/admin/orders/${id}/events`),
    sendInvoice: (id) => api.post(`/admin/orders/${id}/send-invoice`),
    // Invoices
    getInvoices: (params) => api.get('/admin/invoices', { params }),
    downloadInvoice: (id) => api.get(`/admin/invoices/${id}/download`, { responseType: 'blob' }),
    // Exports
    exportOrders: () => api.get('/admin/export/orders.csv', { responseType: 'blob' }),
    exportCustomers: () => api.get('/admin/export/customers.csv', { responseType: 'blob' }),
    // Coupons
    getCoupons: () => api.get('/admin/coupons'),
    createCoupon: (data) => api.post('/admin/coupons', data),
    updateCoupon: (id, data) => api.put(`/admin/coupons/${id}`, data),
    deleteCoupon: (id) => api.delete(`/admin/coupons/${id}`),
    // Notifications
    getNotifications: (params) => api.get('/admin/notifications', { params }),
    testEmail: (to) => api.post('/admin/settings/test-email', { to }),
    lowStockAlert: (to) => api.post('/admin/alerts/low-stock', { to }),
    // Customer CRM
    getCustomer: (id) => api.get(`/admin/customers/${id}`),
    addCustomerNote: (id, note) => api.post(`/admin/customers/${id}/notes`, { note }),
    deleteNote: (id) => api.delete(`/admin/notes/${id}`),
};

export default api;
