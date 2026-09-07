const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// GET /api/wishlist - List user's wishlist with product details
router.get('/', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT w.id, w.product_id, w.created_at,
                    p.name, p.slug, p.price, p.mrp, p.wholesale_price,
                    p.image_url, p.stock, p.category, p.is_featured
             FROM wishlist_items w
             JOIN products p ON p.id = w.product_id
             WHERE w.user_id = $1
             ORDER BY w.created_at DESC`,
            [req.user.id]
        );
        res.json({ wishlist: result.rows });
    } catch (err) {
        console.error('Get wishlist error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// POST /api/wishlist - Add a product to wishlist
router.post(
    '/',
    [body('product_id').isInt({ min: 1 }).withMessage('Product ID is required')],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { product_id } = req.body;

        try {
            const product = await db.query('SELECT id FROM products WHERE id = $1', [product_id]);
            if (product.rows.length === 0) {
                return res.status(404).json({ error: 'Product not found.' });
            }

            await db.query(
                'INSERT INTO wishlist_items (user_id, product_id) VALUES ($1, $2) ON CONFLICT (user_id, product_id) DO NOTHING',
                [req.user.id, product_id]
            );

            res.status(201).json({ message: 'Added to wishlist.' });
        } catch (err) {
            console.error('Add to wishlist error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// DELETE /api/wishlist/:productId - Remove from wishlist
router.delete('/:productId', async (req, res) => {
    try {
        const result = await db.query(
            'DELETE FROM wishlist_items WHERE user_id = $1 AND product_id = $2 RETURNING id',
            [req.user.id, req.params.productId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Item not in wishlist.' });
        }
        res.json({ message: 'Removed from wishlist.' });
    } catch (err) {
        console.error('Remove from wishlist error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;