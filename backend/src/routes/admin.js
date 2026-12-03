const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { requireAdmin } = require('../middleware/admin');
const { sendOrderConfirmation, sendOrderStatusUpdate } = require('../utils/email');
const { generateInvoice } = require('../utils/invoice');
const { fetchOrderFull, addOrderEvent, STATUSES } = require('../utils/helpers');

const router = express.Router();

// All admin routes require authentication + admin role
router.use(requireAdmin);

// =====================
// DASHBOARD STATS
// =====================

// GET /api/admin/dashboard - Get dashboard statistics
router.get('/dashboard', async (req, res) => {
    try {
        const [productCount, userCount, orderCount, revenueResult, recentOrders, lowStock, pendingReviews, pendingPayments, featuredCount] = await Promise.all([
            db.query('SELECT COUNT(*) FROM products'),
            db.query('SELECT COUNT(*) FROM users'),
            db.query('SELECT COUNT(*) FROM orders'),
            db.query('SELECT COALESCE(SUM(total), 0) as revenue FROM orders WHERE status != $1', ['cancelled']),
            db.query(
                `SELECT o.id, o.status, o.total, o.created_at, u.name as user_name
           FROM orders o JOIN users u ON o.user_id = u.id
           ORDER BY o.created_at DESC LIMIT 5`
            ),
            db.query(
                `SELECT id, name, slug, stock, category FROM products
                 WHERE stock <= 20 ORDER BY stock ASC LIMIT 10`
            ),
            db.query(
                `SELECT COUNT(*)::int AS total FROM product_reviews
                 WHERE is_approved = FALSE AND is_rejected = FALSE`
            ),
            db.query(
                `SELECT COUNT(*)::int AS total FROM orders
                 WHERE status NOT IN ('cancelled', 'delivered') AND payment_status = 'pending'`
            ),
            db.query('SELECT COUNT(*) FROM products WHERE is_featured = TRUE'),
        ]);

        res.json({
            stats: {
                totalProducts: parseInt(productCount.rows[0].count),
                totalUsers: parseInt(userCount.rows[0].count),
                totalOrders: parseInt(orderCount.rows[0].count),
                totalRevenue: parseFloat(revenueResult.rows[0].revenue),
                featuredProducts: parseInt(featuredCount.rows[0].count),
                lowStockCount: lowStock.rows.length,
                pendingReviews: pendingReviews.rows[0].total,
                pendingPayments: pendingPayments.rows[0].total,
            },
            recentOrders: recentOrders.rows,
            lowStockProducts: lowStock.rows,
        });
    } catch (err) {
        console.error('Dashboard stats error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// =====================
// PRODUCTS CRUD
// =====================

// GET /api/admin/products - List all products (with pagination)
router.get('/products', async (req, res) => {
    const { page = 1, limit = 20, search } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [];
    let paramIndex = 1;
    let whereClause = 'WHERE 1=1';

    if (search) {
        whereClause += ` AND (name ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`;
        params.push(`%${search}%`);
        paramIndex++;
    }

    try {
        const countResult = await db.query(`SELECT COUNT(*) FROM products ${whereClause}`, params);
        const total = parseInt(countResult.rows[0].count);

        const result = await db.query(
            `SELECT * FROM products ${whereClause} ORDER BY is_featured DESC, created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
            [...params, parseInt(limit), offset]
        );

        res.json({
            products: result.rows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit)),
            },
        });
    } catch (err) {
        console.error('Admin list products error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// POST /api/admin/products - Create a product
router.post(
    '/products',
    [
        body('name').trim().notEmpty().withMessage('Name is required'),
        body('slug').trim().notEmpty().withMessage('Slug is required'),
        body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
        body('mrp').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('MRP must be a positive number'),
        body('wholesale_price').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Wholesale price must be a positive number'),
        body('is_featured').optional().isBoolean().withMessage('is_featured must be a boolean'),
        body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, slug, description, price, mrp, wholesale_price, is_featured, image_url, category, stock } = req.body;

        try {
            // Check slug uniqueness
            const existing = await db.query('SELECT id FROM products WHERE slug = $1', [slug]);
            if (existing.rows.length > 0) {
                return res.status(409).json({ error: 'A product with this slug already exists.' });
            }

            // Use provided wholesale_price/mrp; fall back to price if missing
            const finalWholesale = wholesale_price !== undefined && wholesale_price !== null ? wholesale_price : price;
            const finalMrp = mrp !== undefined && mrp !== null ? mrp : finalWholesale;

            const result = await db.query(
                `INSERT INTO products (name, slug, description, price, mrp, wholesale_price, is_featured, image_url, category, stock)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING *`,
                [name, slug, description || null, price, finalMrp, finalWholesale, !!is_featured, image_url || null, category || null, stock]
            );

            res.status(201).json({ product: result.rows[0] });
        } catch (err) {
            console.error('Create product error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// PUT /api/admin/products/:id - Update a product
router.put(
    '/products/:id',
    [
        body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
        body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
        body('mrp').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('MRP must be a positive number'),
        body('wholesale_price').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Wholesale price must be a positive number'),
        body('is_featured').optional().isBoolean().withMessage('is_featured must be a boolean'),
        body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { id } = req.params;
        const { name, slug, description, price, mrp, wholesale_price, is_featured, image_url, category, stock } = req.body;

        try {
            // Check product exists
            const existing = await db.query('SELECT * FROM products WHERE id = $1', [id]);
            if (existing.rows.length === 0) {
                return res.status(404).json({ error: 'Product not found.' });
            }

            // If slug is being changed, check uniqueness
            if (slug && slug !== existing.rows[0].slug) {
                const slugCheck = await db.query('SELECT id FROM products WHERE slug = $1 AND id != $2', [slug, id]);
                if (slugCheck.rows.length > 0) {
                    return res.status(409).json({ error: 'Another product already uses this slug.' });
                }
            }

            const product = existing.rows[0];
            const updatedName = name !== undefined ? name : product.name;
            const updatedSlug = slug !== undefined ? slug : product.slug;
            const updatedDescription = description !== undefined ? description : product.description;
            const updatedPrice = price !== undefined ? price : product.price;
            const updatedMrp = mrp !== undefined ? mrp : product.mrp;
            const updatedWholesale = wholesale_price !== undefined ? wholesale_price : product.wholesale_price;
            const updatedFeatured = is_featured !== undefined ? !!is_featured : product.is_featured;
            const updatedImageUrl = image_url !== undefined ? image_url : product.image_url;
            const updatedCategory = category !== undefined ? category : product.category;
            const updatedStock = stock !== undefined ? stock : product.stock;

            const result = await db.query(
                `UPDATE products
           SET name = $1, slug = $2, description = $3, price = $4,
               mrp = $5, wholesale_price = $6, is_featured = $7,
               image_url = $8, category = $9, stock = $10, updated_at = NOW()
           WHERE id = $11
           RETURNING *`,
                [updatedName, updatedSlug, updatedDescription, updatedPrice, updatedMrp, updatedWholesale, updatedFeatured, updatedImageUrl, updatedCategory, updatedStock, id]
            );

            res.json({ product: result.rows[0] });
        } catch (err) {
            console.error('Update product error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// DELETE /api/admin/products/:id - Delete a product
router.delete('/products/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await db.query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found.' });
        }
        res.json({ message: 'Product deleted successfully.' });
    } catch (err) {
        console.error('Delete product error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// =====================
// USERS MANAGEMENT
// =====================

// GET /api/admin/users - List all users
router.get('/users', async (req, res) => {
    const { page = 1, limit = 20, search } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [];
    let paramIndex = 1;
    let whereClause = 'WHERE 1=1';

    if (search) {
        whereClause += ` AND (name ILIKE $${paramIndex} OR email ILIKE $${paramIndex})`;
        params.push(`%${search}%`);
        paramIndex++;
    }

    try {
        const countResult = await db.query(`SELECT COUNT(*) FROM users ${whereClause}`, params);
        const total = parseInt(countResult.rows[0].count);

        const result = await db.query(
            `SELECT id, name, email, is_admin, created_at, updated_at
           FROM users ${whereClause}
           ORDER BY created_at DESC
           LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
            [...params, parseInt(limit), offset]
        );

        res.json({
            users: result.rows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit)),
            },
        });
    } catch (err) {
        console.error('Admin list users error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// GET /api/admin/users/:id - Get single user with order count
router.get('/users/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const userResult = await db.query(
            'SELECT id, name, email, is_admin, created_at, updated_at FROM users WHERE id = $1',
            [id]
        );
        if (userResult.rows.length === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const orderResult = await db.query(
            'SELECT COUNT(*) as order_count, COALESCE(SUM(total), 0) as total_spent FROM orders WHERE user_id = $1',
            [id]
        );

        res.json({
            user: {
                ...userResult.rows[0],
                orderCount: parseInt(orderResult.rows[0].order_count),
                totalSpent: parseFloat(orderResult.rows[0].total_spent),
            },
        });
    } catch (err) {
        console.error('Get user error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// PUT /api/admin/users/:id - Update user (name, email, is_admin)
router.put(
    '/users/:id',
    [
        body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
        body('email').optional().isEmail().withMessage('Valid email is required'),
        body('is_admin').optional().isBoolean().withMessage('is_admin must be a boolean'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { id } = req.params;
        const { name, email, is_admin, password } = req.body;

        try {
            const existing = await db.query('SELECT * FROM users WHERE id = $1', [id]);
            if (existing.rows.length === 0) {
                return res.status(404).json({ error: 'User not found.' });
            }

            // If email is being changed, check uniqueness
            if (email && email !== existing.rows[0].email) {
                const emailCheck = await db.query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, id]);
                if (emailCheck.rows.length > 0) {
                    return res.status(409).json({ error: 'Email already in use.' });
                }
            }

            const user = existing.rows[0];
            const updatedName = name !== undefined ? name : user.name;
            const updatedEmail = email !== undefined ? email : user.email;
            const updatedIsAdmin = is_admin !== undefined ? is_admin : user.is_admin;

            let query, params;
            if (password) {
                const hashedPassword = await bcrypt.hash(password, 10);
                query = `UPDATE users SET name = $1, email = $2, is_admin = $3, password = $4, updated_at = NOW() WHERE id = $5 RETURNING id, name, email, is_admin, created_at, updated_at`;
                params = [updatedName, updatedEmail, updatedIsAdmin, hashedPassword, id];
            } else {
                query = `UPDATE users SET name = $1, email = $2, is_admin = $3, updated_at = NOW() WHERE id = $4 RETURNING id, name, email, is_admin, created_at, updated_at`;
                params = [updatedName, updatedEmail, updatedIsAdmin, id];
            }

            const result = await db.query(query, params);
            res.json({ user: result.rows[0] });
        } catch (err) {
            console.error('Update user error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// DELETE /api/admin/users/:id - Delete a user
router.delete('/users/:id', async (req, res) => {
    const { id } = req.params;

    try {
        // Don't allow deleting yourself
        if (parseInt(id) === req.user.id) {
            return res.status(400).json({ error: 'You cannot delete your own account.' });
        }

        const result = await db.query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }
        res.json({ message: 'User deleted successfully.' });
    } catch (err) {
        console.error('Delete user error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// =====================
// ORDERS MANAGEMENT
// =====================

// GET /api/admin/orders - List all orders
router.get('/orders', async (req, res) => {
    const { page = 1, limit = 20, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [];
    let paramIndex = 1;
    let whereClause = 'WHERE 1=1';

    if (status) {
        whereClause += ` AND o.status = $${paramIndex++}`;
        params.push(status);
    }

    try {
        const countResult = await db.query(
            `SELECT COUNT(*) FROM orders o ${whereClause}`,
            params
        );
        const total = parseInt(countResult.rows[0].count);

        const result = await db.query(
            `SELECT o.id, o.status, o.total, o.shipping_address, o.remarks, o.created_at,
              u.id as user_id, u.name as user_name, u.email as user_email,
              json_agg(
                json_build_object(
                  'id', oi.id,
                  'product_id', oi.product_id,
                  'name', p.name,
                  'price', oi.price,
                  'quantity', oi.quantity,
                  'image_url', p.image_url
                )
              ) AS items
           FROM orders o
           JOIN users u ON o.user_id = u.id
           JOIN order_items oi ON o.id = oi.order_id
           JOIN products p ON oi.product_id = p.id
           ${whereClause}
           GROUP BY o.id, u.id, u.name, u.email
           ORDER BY o.created_at DESC
           LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
            [...params, parseInt(limit), offset]
        );

        res.json({
            orders: result.rows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit)),
            },
        });
    } catch (err) {
        console.error('Admin list orders error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// GET /api/admin/orders/:id - Get single order details
router.get('/orders/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await db.query(
            `SELECT o.id, o.status, o.total, o.shipping_address, o.remarks, o.created_at, o.updated_at,
              u.id as user_id, u.name as user_name, u.email as user_email,
              json_agg(
                json_build_object(
                  'id', oi.id,
                  'product_id', oi.product_id,
                  'name', p.name,
                  'price', oi.price,
                  'quantity', oi.quantity,
                  'image_url', p.image_url
                )
              ) AS items
           FROM orders o
           JOIN users u ON o.user_id = u.id
           JOIN order_items oi ON o.id = oi.order_id
           JOIN products p ON oi.product_id = p.id
           WHERE o.id = $1
           GROUP BY o.id, u.id, u.name, u.email`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Order not found.' });
        }

        res.json({ order: result.rows[0] });
    } catch (err) {
        console.error('Get order error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// PUT /api/admin/orders/:id/status - Update order status (tracking event + email)
router.put(
    '/orders/:id/status',
    [
        body('status').trim().isIn(STATUSES).withMessage('Invalid status value'),
        body('note').optional().trim(),
        body('notify').optional().isBoolean(),
        body('cancel_reason').optional().trim(),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
        const { id } = req.params;
        const { status, note, notify = true, cancel_reason } = req.body;
        try {
            const existing = await db.query('SELECT * FROM orders WHERE id = $1', [id]);
            if (existing.rows.length === 0) return res.status(404).json({ error: 'Order not found.' });
            const prev = existing.rows[0];
            if (prev.status === status) return res.status(400).json({ error: `Order is already ${status}.` });
            if (status === 'cancelled' && prev.status !== 'cancelled') {
                const items = await db.query('SELECT product_id, quantity FROM order_items WHERE order_id = $1', [id]);
                for (const item of items.rows) await db.query('UPDATE products SET stock = stock + $1 WHERE id = $2', [item.quantity, item.product_id]);
            }
            await db.query(
                `UPDATE orders SET status = $1, updated_at = NOW(),
                    delivered_at = CASE WHEN $1 = 'delivered' THEN NOW() ELSE delivered_at END,
                    cancel_reason = CASE WHEN $1 = 'cancelled' THEN $2 ELSE cancel_reason END
                 WHERE id = $3`,
                [status, cancel_reason || note || null, id]
            );
            await addOrderEvent(id, status, note || null, 'admin');
            const order = await fetchOrderFull(id);
            let emailResult = null;
            if (notify && order.email) emailResult = await sendOrderStatusUpdate(order, order.email, order.user_name);
            res.json({ order, email: emailResult });
        } catch (err) {
            console.error('Update order status error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);


// PUT /api/admin/orders/:id/remarks - Update order remarks
router.put(
    '/orders/:id/remarks',
    [
        body('remarks').optional().isString().withMessage('Remarks must be a string').trim(),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { id } = req.params;
        const { remarks } = req.body;

        try {
            const existing = await db.query('SELECT * FROM orders WHERE id = $1', [id]);
            if (existing.rows.length === 0) {
                return res.status(404).json({ error: 'Order not found.' });
            }

            const result = await db.query(
                'UPDATE orders SET remarks = $1, updated_at = NOW() WHERE id = $2 RETURNING id, remarks',
                [remarks || null, id]
            );

            res.json({ order: result.rows[0] });
        } catch (err) {
            console.error('Update order remarks error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// DELETE /api/admin/orders/:id - Delete an order
router.delete('/orders/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await db.query('DELETE FROM orders WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Order not found.' });
        }
        res.json({ message: 'Order deleted successfully.' });
    } catch (err) {
        console.error('Delete order error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// =====================
// HERO SLIDES MANAGEMENT
// =====================

// GET /api/admin/hero-slides - List all hero slides
router.get('/hero-slides', async (req, res) => {
    try {
        const result = await db.query(
            'SELECT * FROM hero_slides ORDER BY sort_order ASC, created_at DESC'
        );
        res.json({ slides: result.rows });
    } catch (err) {
        console.error('Get hero slides error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// POST /api/admin/hero-slides - Create a hero slide
router.post(
    '/hero-slides',
    [
        body('title').trim().notEmpty().withMessage('Title is required'),
        body('image_url').trim().notEmpty().withMessage('Image URL is required'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { title, subtitle, image_url, sort_order, is_active } = req.body;

        try {
            const result = await db.query(
                `INSERT INTO hero_slides (title, subtitle, image_url, sort_order, is_active)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
                [title, subtitle || null, image_url, sort_order || 0, is_active !== undefined ? is_active : true]
            );

            res.status(201).json({ slide: result.rows[0] });
        } catch (err) {
            console.error('Create hero slide error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// PUT /api/admin/hero-slides/:id - Update a hero slide
router.put(
    '/hero-slides/:id',
    [
        body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
        body('image_url').optional().trim().notEmpty().withMessage('Image URL cannot be empty'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { id } = req.params;
        const { title, subtitle, image_url, sort_order, is_active } = req.body;

        try {
            const existing = await db.query('SELECT * FROM hero_slides WHERE id = $1', [id]);
            if (existing.rows.length === 0) {
                return res.status(404).json({ error: 'Hero slide not found.' });
            }

            const slide = existing.rows[0];
            const result = await db.query(
                `UPDATE hero_slides
           SET title = $1, subtitle = $2, image_url = $3,
               sort_order = $4, is_active = $5, updated_at = NOW()
           WHERE id = $6
           RETURNING *`,
                [
                    title !== undefined ? title : slide.title,
                    subtitle !== undefined ? subtitle : slide.subtitle,
                    image_url !== undefined ? image_url : slide.image_url,
                    sort_order !== undefined ? sort_order : slide.sort_order,
                    is_active !== undefined ? is_active : slide.is_active,
                    id,
                ]
            );

            res.json({ slide: result.rows[0] });
        } catch (err) {
            console.error('Update hero slide error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// DELETE /api/admin/hero-slides/:id - Delete a hero slide
router.delete('/hero-slides/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await db.query('DELETE FROM hero_slides WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Hero slide not found.' });
        }
        res.json({ message: 'Hero slide deleted successfully.' });
    } catch (err) {
        console.error('Delete hero slide error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// =====================
// EMAIL NOTIFICATIONS
// =====================

// POST /api/admin/orders/:id/send-confirmation - Send order confirmation email
router.post('/orders/:id/send-confirmation', async (req, res) => {
    const { id } = req.params;

    try {
        const orderResult = await db.query(
            `SELECT o.*, u.name as user_name, u.email as user_email
           FROM orders o JOIN users u ON o.user_id = u.id
           WHERE o.id = $1`,
            [id]
        );

        if (orderResult.rows.length === 0) {
            return res.status(404).json({ error: 'Order not found.' });
        }

        const order = await fetchOrderFull(id);
        let pdf = null;
        try { pdf = await generateInvoice(order, { name: order.user_name, email: order.user_email }); } catch (_) { }
        const result = await sendOrderConfirmation(order, order.email || order.user_email, order.user_name, pdf);

        if (result.success) {
            res.json({ message: 'Confirmation email sent successfully.', messageId: result.messageId });
        } else {
            res.status(500).json({ error: 'Failed to send email. SMTP may not be configured.', details: result.error });
        }
    } catch (err) {
        console.error('Send confirmation email error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// POST /api/admin/orders/:id/send-status-update - Send order status update email
router.post('/orders/:id/send-status-update', async (req, res) => {
    const { id } = req.params;

    try {
        const orderResult = await db.query(
            `SELECT o.*, u.name as user_name, u.email as user_email
           FROM orders o JOIN users u ON o.user_id = u.id
           WHERE o.id = $1`,
            [id]
        );

        if (orderResult.rows.length === 0) {
            return res.status(404).json({ error: 'Order not found.' });
        }

        const order = orderResult.rows[0];
        const result = await sendOrderStatusUpdate(order, order.user_email, order.user_name);

        if (result.success) {
            res.json({ message: 'Status update email sent successfully.', messageId: result.messageId });
        } else {
            res.status(500).json({ error: 'Failed to send email. SMTP may not be configured.', details: result.error });
        }
    } catch (err) {
        console.error('Send status update email error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// =====================
// SETTINGS
// =====================

// GET /api/admin/settings - Get all settings
router.get('/settings', async (req, res) => {
    try {
        const result = await db.query('SELECT key, value, updated_at FROM settings ORDER BY key');
        const settings = {};
        result.rows.forEach((row) => {
            settings[row.key] = row.value;
        });
        res.json({ settings });
    } catch (err) {
        console.error('Get settings error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// PUT /api/admin/settings/:key - Update a setting
router.put(
    '/settings/:key',
    [
        body('value').trim().notEmpty().withMessage('Value is required'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { key } = req.params;
        const { value } = req.body;

        try {
            const result = await db.query(
                `INSERT INTO settings (key, value, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (key)
         DO UPDATE SET value = $2, updated_at = NOW()
         RETURNING *`,
                [key, value]
            );

            res.json({ setting: result.rows[0] });
        } catch (err) {
            console.error('Update setting error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// =====================
// PRODUCT CATEGORIES
// =====================

// GET /api/admin/categories - List all categories
router.get('/categories', async (req, res) => {
    try {
        const result = await db.query(
            'SELECT id, name, moq FROM categories ORDER BY name'
        );
        res.json({ categories: result.rows });
    } catch (err) {
        console.error('Get categories error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// POST /api/admin/categories - Create a new category
router.post(
    '/categories',
    [
        body('name').trim().notEmpty().withMessage('Category name is required'),
        body('moq').optional({ nullable: true }).isInt({ min: 1 }).withMessage('MOQ must be at least 1'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, moq } = req.body;

        try {
            // Check name uniqueness
            const existing = await db.query('SELECT id FROM categories WHERE name = $1', [name]);
            if (existing.rows.length > 0) {
                return res.status(409).json({ error: 'A category with this name already exists.' });
            }

            const result = await db.query(
                `INSERT INTO categories (name, moq) VALUES ($1, $2) RETURNING *`,
                [name, moq ? moq : 1]
            );

            res.status(201).json({ category: result.rows[0] });
        } catch (err) {
            console.error('Create category error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// PUT /api/admin/categories/:id - Update a category
router.put(
    '/categories/:id',
    [
        body('name').optional().trim().notEmpty().withMessage('Category name cannot be empty'),
        body('moq').optional({ nullable: true }).isInt({ min: 1 }).withMessage('MOQ must be at least 1'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { id } = req.params;
        const { name, moq } = req.body;

        try {
            // Check category exists
            const existing = await db.query('SELECT * FROM categories WHERE id = $1', [id]);
            if (existing.rows.length === 0) {
                return res.status(404).json({ error: 'Category not found.' });
            }

            // If name is being changed, check uniqueness
            if (name && name !== existing.rows[0].name) {
                const nameCheck = await db.query('SELECT id FROM categories WHERE name = $1 AND id != $2', [name, id]);
                if (nameCheck.rows.length > 0) {
                    return res.status(409).json({ error: 'Another category already uses this name.' });
                }
            }

            const result = await db.query(
                `UPDATE categories SET name = $1, moq = $2, updated_at = NOW() WHERE id = $3 RETURNING *`,
                [name !== undefined ? name : existing.rows[0].name, moq !== undefined ? moq : existing.rows[0].moq, id]
            );

            res.json({ category: result.rows[0] });
        } catch (err) {
            console.error('Update category error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// DELETE /api/admin/categories/:id - Delete a category
router.delete('/categories/:id', async (req, res) => {
    const { id } = req.params;

    try {
        // Check if category is in use by products
        const productCount = await db.query(
            'SELECT COUNT(*) as count FROM products WHERE category = (SELECT name FROM categories WHERE id = $1)',
            [id]
        );

        if (parseInt(productCount.rows[0].count) > 0) {
            return res.status(400).json({ error: 'Cannot delete category that is being used by products.' });
        }

        const result = await db.query('DELETE FROM categories WHERE id = $1 RETURNING id', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Category not found.' });
        }

        res.json({ message: 'Category deleted successfully.' });
    } catch (err) {
        console.error('Delete category error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// =====================
// REVIEWS MODERATION
// =====================

// GET /api/admin/reviews - List reviews for moderation (paginated, optional status filter)
router.get('/reviews', async (req, res) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const offset = (page - 1) * limit;
    const status = req.query.status || 'pending'; // pending | approved | rejected | all

    const params = [];
    let whereClause = 'WHERE 1=1';
    if (status === 'pending') {
        whereClause += ' AND r.is_approved = FALSE AND r.is_rejected = FALSE';
    } else if (status === 'approved') {
        whereClause += ' AND r.is_approved = TRUE';
    } else if (status === 'rejected') {
        whereClause += ' AND r.is_rejected = TRUE';
    }

    try {
        const countRes = await db.query(`SELECT COUNT(*)::int AS total FROM product_reviews r ${whereClause}`, params);
        const total = countRes.rows[0].total;

        params.push(limit, offset);
        const result = await db.query(
            `SELECT r.id, r.product_id, r.user_id, r.rating, r.title, r.body,
                    r.delivery_rating, r.quality_rating,
                    r.is_approved, r.is_rejected, r.rejection_reason, r.created_at,
                    p.name AS product_name, p.slug AS product_slug, p.image_url AS product_image,
                    u.name AS user_name, u.email AS user_email,
                    COALESCE(
                        (SELECT json_agg(ri.image_url ORDER BY ri.sort_order, ri.id)
                           FROM review_images ri WHERE ri.review_id = r.id),
                        '[]'::json
                    ) AS images
             FROM product_reviews r
             JOIN products p ON p.id = r.product_id
             JOIN users u ON u.id = r.user_id
             ${whereClause}
             ORDER BY r.created_at DESC
             LIMIT $${params.length - 1} OFFSET $${params.length}`,
            params
        );

        res.json({
            reviews: result.rows,
            pagination: {
                page, limit, total,
                totalPages: Math.ceil(total / limit) || 1,
            },
        });
    } catch (err) {
        console.error('Admin get reviews error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// PUT /api/admin/reviews/:id/approve - Approve a review
router.put('/reviews/:id/approve', async (req, res) => {
    try {
        const result = await db.query(
            `UPDATE product_reviews
             SET is_approved = TRUE, is_rejected = FALSE, rejection_reason = NULL, updated_at = NOW()
             WHERE id = $1
             RETURNING id, is_approved, is_rejected`,
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Review not found.' });
        }
        res.json({ review: result.rows[0], message: 'Review approved.' });
    } catch (err) {
        console.error('Approve review error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// PUT /api/admin/reviews/:id/reject - Reject a review
router.put(
    '/reviews/:id/reject',
    [
        body('reason').optional({ checkFalsy: true }).isLength({ max: 255 }),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        try {
            const result = await db.query(
                `UPDATE product_reviews
                 SET is_approved = FALSE, is_rejected = TRUE, rejection_reason = $2, updated_at = NOW()
                 WHERE id = $1
                 RETURNING id, is_approved, is_rejected, rejection_reason`,
                [req.params.id, req.body.reason || null]
            );
            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Review not found.' });
            }
            res.json({ review: result.rows[0], message: 'Review rejected.' });
        } catch (err) {
            console.error('Reject review error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// DELETE /api/admin/reviews/:id - Delete a review
router.delete('/reviews/:id', async (req, res) => {
    try {
        const result = await db.query('DELETE FROM product_reviews WHERE id = $1 RETURNING id', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Review not found.' });
        }
        res.json({ message: 'Review deleted.' });
    } catch (err) {
        console.error('Admin delete review error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// =====================
// DELIVERY IMAGES MODERATION
// =====================

// GET /api/admin/delivery-images - List delivery images (admin)
router.get('/delivery-images', async (req, res) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 24, 1), 100);
    const offset = (page - 1) * limit;

    try {
        const countRes = await db.query('SELECT COUNT(*)::int AS total FROM delivery_images');
        const total = countRes.rows[0].total;

        const result = await db.query(
            `SELECT di.id, di.user_id, di.product_id, di.image_url, di.caption,
                    di.customer_name, di.location, di.is_featured, di.is_approved, di.created_at,
                    p.name AS product_name, p.slug AS product_slug
             FROM delivery_images di
             LEFT JOIN products p ON p.id = di.product_id
             ORDER BY di.created_at DESC
             LIMIT $1 OFFSET $2`,
            [limit, offset]
        );

        res.json({
            images: result.rows,
            pagination: {
                page, limit, total,
                totalPages: Math.ceil(total / limit) || 1,
            },
        });
    } catch (err) {
        console.error('Admin get delivery images error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// PUT /api/admin/delivery-images/:id/feature - Toggle featured flag
router.put('/delivery-images/:id/feature', async (req, res) => {
    try {
        const result = await db.query(
            `UPDATE delivery_images
             SET is_featured = NOT is_featured
             WHERE id = $1
             RETURNING id, is_featured`,
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Image not found.' });
        }
        res.json({ image: result.rows[0] });
    } catch (err) {
        console.error('Toggle featured delivery image error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// DELETE /api/admin/delivery-images/:id - Delete a delivery image (admin)
router.delete('/delivery-images/:id', async (req, res) => {
    try {
        const result = await db.query('DELETE FROM delivery_images WHERE id = $1 RETURNING id', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Image not found.' });
        }
        res.json({ message: 'Image deleted.' });
    } catch (err) {
        console.error('Admin delete delivery image error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
