// ==========================================
// Rute Otentikasi (Login)
// ==========================================

const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/adminDatabase');
const validate = require('../validators/validate');
const { loginSchema } = require('../validators/authValidator');
const { loginLimiter } = require('../config/rateLimiter');  // ← tambahan

const router = express.Router();

// POST /api/auth/login – dengan rate limiter dan validasi
router.post('/login', loginLimiter, validate(loginSchema), async (req, res) => {
    try {
        const { username, password } = req.body;

        const result = await pool.query(
            'SELECT * FROM users WHERE username = $1',
            [username]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                error: 'Username atau password salah'
            });
        }

        const user = result.rows[0];

        const passwordValid = await bcrypt.compare(password, user.password_hash);
        if (!passwordValid) {
            return res.status(401).json({
                error: 'Username atau password salah'
            });
        }

        const token = jwt.sign(
            {
                tenant_id: user.tenant_id,
                user_id: user.id,
                username: user.username,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
        );

        res.json({
            message: 'Login berhasil',
            token: token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                tenant_id: user.tenant_id
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal melakukan login' });
    }
});

module.exports = router;