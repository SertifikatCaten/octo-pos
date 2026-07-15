// ==========================================
// Rute Manajemen Kasir
// ==========================================

const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const pool = require('../config/adminDatabase'); // adminDatabase karena bypass RLS
const tenantResolver = require('../middleware/tenantResolver');
const ownerOnly = require('../middleware/ownerOnly');   // ← tambahkan
const validate = require('../validators/validate');
const { createUserSchema, updateUserSchema } = require('../validators/userValidator');

// Middleware: hanya owner yang boleh


// GET /api/users – daftar kasir tenant
router.get('/', tenantResolver, ownerOnly, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, username, role, dibuat_pada FROM users WHERE tenant_id = $1 ORDER BY username',
            [req.tenant_id]
        );
        res.json({ tenant_id: req.tenant_id, users: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal mengambil daftar kasir' });
    }
});

// POST /api/users – tambah kasir
router.post('/', tenantResolver, ownerOnly, validate(createUserSchema), async (req, res) => {
    try {
        const { username, password, role } = req.body;

        // Cek username unik dalam tenant
        const existing = await pool.query(
            'SELECT id FROM users WHERE username = $1 AND tenant_id = $2',
            [username, req.tenant_id]
        );
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Username sudah digunakan' });
        }

        const password_hash = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `INSERT INTO users (tenant_id, username, password_hash, role)
             VALUES ($1, $2, $3, $4) RETURNING id, username, role, dibuat_pada`,
            [req.tenant_id, username, password_hash, role || 'kasir']
        );

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal menambah kasir' });
    }
});

// PUT /api/users/:id – update kasir
router.put('/:id', tenantResolver, ownerOnly, validate(updateUserSchema), async (req, res) => {
    try {
        const { id } = req.params;
        const { username, password, role } = req.body;

        // Pastikan user dalam tenant yang sama
        const userCheck = await pool.query(
            'SELECT * FROM users WHERE id = $1 AND tenant_id = $2',
            [id, req.tenant_id]
        );
        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'User tidak ditemukan' });
        }

        const fields = [];
        const values = [];
        let paramCount = 1;

        if (username) {
            fields.push(`username = $${paramCount++}`);
            values.push(username);
        }
        if (password) {
            const password_hash = await bcrypt.hash(password, 10);
            fields.push(`password_hash = $${paramCount++}`);
            values.push(password_hash);
        }
        if (role) {
            fields.push(`role = $${paramCount++}`);
            values.push(role);
        }

        if (fields.length === 0) {
            return res.status(400).json({ error: 'Tidak ada field yang diupdate' });
        }

        values.push(id);
        values.push(req.tenant_id);

        const query = `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramCount++} AND tenant_id = $${paramCount} RETURNING id, username, role, dibuat_pada`;
        const result = await pool.query(query, values);

        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal mengupdate user' });
    }
});

// DELETE /api/users/:id – hapus kasir
router.delete('/:id', tenantResolver, ownerOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            'DELETE FROM users WHERE id = $1 AND tenant_id = $2 RETURNING id, username',
            [id, req.tenant_id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User tidak ditemukan' });
        }
        res.json({ message: `User ${result.rows[0].username} berhasil dihapus` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal menghapus user' });
    }
});

module.exports = router;