const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// Helper: fetch a single address if it belongs to the user
const getOwnedAddress = async (id, userId) => {
    const result = await db.query(
        'SELECT * FROM user_addresses WHERE id = $1 AND user_id = $2',
        [id, userId]
    );
    return result.rows[0] || null;
};

// GET /api/addresses - List user's saved addresses
router.get('/', async (req, res) => {
    try {
        const result = await db.query(
            'SELECT * FROM user_addresses WHERE user_id = $1 ORDER BY is_default DESC, updated_at DESC',
            [req.user.id]
        );
        res.json({ addresses: result.rows });
    } catch (err) {
        console.error('Get addresses error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

const addressValidators = [
    body('full_name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be 2-100 characters'),
    body('phone').optional().trim().matches(/^[+]?[0-9 ]{10,15}$/).withMessage('Enter a valid phone number (10-15 digits)'),
    body('address_line1').optional().trim().notEmpty().withMessage('Address Line 1 is required'),
    body('address_line2').optional({ checkFalsy: true }).trim().isLength({ max: 200 }),
    body('city').optional().trim().notEmpty().withMessage('City is required'),
    body('state').optional().trim().notEmpty().withMessage('State is required'),
    body('pincode').optional().trim().matches(/^[0-9]{6}$/).withMessage('Enter a valid 6-digit pincode'),
    body('label').optional({ checkFalsy: true }).isLength({ max: 80 }),
    body('address').optional({ checkFalsy: true }).trim().isLength({ max: 1000 }),
    body('is_default').optional().isBoolean().withMessage('is_default must be a boolean'),
];

// POST /api/addresses - Save a new address
router.post(
    '/',
    addressValidators,
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { label, address, phone, is_default } = req.body;
        const fullName = req.body.full_name ?? null;
        const line1 = req.body.address_line1 ?? null;
        const line2 = req.body.address_line2 ?? null;
        const city = req.body.city ?? null;
        const state = req.body.state ?? null;
        const pincode = req.body.pincode ?? null;

        // Require either structured fields or the legacy plain-text address
        if (!line1 && !address) {
            return res.status(400).json({ errors: [{ msg: 'Address is required' }] });
        }

        try {
            // Clear existing default if this one is default
            if (is_default) {
                await db.query(
                    'UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1',
                    [req.user.id]
                );
            }

            const result = await db.query(
                `INSERT INTO user_addresses
                   (user_id, full_name, phone, address_line1, address_line2, city, state, pincode, label, address, is_default)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                 RETURNING *`,
                [
                    req.user.id,
                    fullName ?? label,
                    phone || null,
                    line1 ?? address,
                    line2,
                    city,
                    state,
                    pincode,
                    label || null,
                    address || [line1, line2].filter(Boolean).join(', '),
                    is_default ? true : false,
                ]
            );
            res.status(201).json({ address: result.rows[0] });
        } catch (err) {
            console.error('Create address error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// PUT /api/addresses/:id/default - Set an address as default
router.put('/:id/default', async (req, res) => {
    try {
        const existing = await getOwnAddress(req.params.id, req.user.id);
        if (!existing) {
            return res.status(404).json({ error: 'Address not found.' });
        }

        await db.query(
            'UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1',
            [req.user.id]
        );
        const result = await db.query(
            'UPDATE user_addresses SET is_default = TRUE, updated_at = NOW() WHERE id = $1 RETURNING *',
            [req.params.id]
        );

        res.json({ address: result.rows[0] });
    } catch (err) {
        console.error('Set default address error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// PUT /api/addresses/:id - Update an address
router.put(
    '/:id',
    addressValidators,
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { label, address, phone, is_default } = req.body;
        const fullName = req.body.full_name;
        const line1 = req.body.address_line1;
        const line2 = req.body.address_line2;
        const city = req.body.city;
        const state = req.body.state;
        const pincode = req.body.pincode;

        try {
            const existing = await getOwnAddress(req.params.id, req.user.id);
            if (!existing) {
                return res.status(404).json({ error: 'Address not found.' });
            }

            if (is_default) {
                await db.query(
                    'UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1',
                    [req.user.id]
                );
            }

            const result = await db.query(
                `UPDATE user_addresses
                 SET full_name = $1, phone = $2, address_line1 = $3, address_line2 = $4,
                     city = $5, state = $6, pincode = $7, label = $8, address = $9,
                     is_default = $10, updated_at = NOW()
                 WHERE id = $11
                 RETURNING *`,
                [
                    fullName !== undefined ? fullName : existing.full_name,
                    phone !== undefined ? phone : existing.phone,
                    line1 !== undefined ? line1 : existing.address_line1,
                    line2 !== undefined ? line2 : existing.address_line2,
                    city !== undefined ? city : existing.city,
                    state !== undefined ? state : existing.state,
                    pincode !== undefined ? pincode : existing.pincode,
                    label !== undefined ? label : existing.label,
                    address !== undefined
                        ? address
                        : line1 !== undefined
                        ? [line1, line2 ?? existing.address_line2].filter(Boolean).join(', ')
                        : existing.address,
                    is_default !== undefined ? is_default : existing.is_default,
                    req.params.id,
                ]
            );

            res.json({ address: result.rows[0] });
        } catch (err) {
            console.error('Update address error:', err);
            res.status(500).json({ error: 'Server error.' });
        }
    }
);

// DELETE /api/addresses/:id - Delete an address
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.query(
            'DELETE FROM user_addresses WHERE id = $1 AND user_id = $2 RETURNING id',
            [req.params.id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Address not found.' });
        }
        res.json({ message: 'Address deleted.' });
    } catch (err) {
        console.error('Delete address error:', err);
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
