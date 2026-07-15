const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const tenantResolver = require('../middleware/tenantResolver');
const validate = require('../validators/validate');
const { productSchema, updateProductSchema } = require('../validators/productValidator');

// GET semua produk
router.get('/', tenantResolver, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM products WHERE tenant_id = $1 ORDER BY nama',
            [req.tenant_id]
        );
        res.json({ tenant_id: req.tenant_id, products: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal mengambil produk' });
    }
});

// POST produk baru
router.post('/', tenantResolver, validate(productSchema), async (req, res) => {
    try {
        const { kode_produk, nama, harga, stok, kategori, gambar } = req.body;
        const result = await pool.query(
            `INSERT INTO products (tenant_id, kode_produk, nama, harga, stok, kategori, gambar)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
            [req.tenant_id, kode_produk, nama, harga, stok, kategori || null, gambar || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal menambah produk' });
    }
});

// PUT update produk
router.put('/:id', tenantResolver, validate(updateProductSchema), async (req, res) => {
    try {
        const { id } = req.params;
        const { kode_produk, nama, harga, stok, kategori, gambar } = req.body;

        const fields = [];
        const values = [];
        let paramCount = 1;

        if (kode_produk !== undefined) { fields.push(`kode_produk = $${paramCount++}`); values.push(kode_produk); }
        if (nama !== undefined) { fields.push(`nama = $${paramCount++}`); values.push(nama); }
        if (harga !== undefined) { fields.push(`harga = $${paramCount++}`); values.push(harga); }
        if (stok !== undefined) { fields.push(`stok = $${paramCount++}`); values.push(stok); }
        if (kategori !== undefined) { fields.push(`kategori = $${paramCount++}`); values.push(kategori); }
        if (gambar !== undefined) { fields.push(`gambar = $${paramCount++}`); values.push(gambar); }

        if (fields.length === 0) {
            return res.status(400).json({ error: 'Tidak ada field yang diupdate' });
        }

        values.push(id);
        values.push(req.tenant_id);

        const query = `UPDATE products SET ${fields.join(', ')} WHERE id = $${paramCount++} AND tenant_id = $${paramCount} RETURNING *`;
        const result = await pool.query(query, values);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Produk tidak ditemukan' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal mengupdate produk' });
    }
});

// DELETE produk
router.delete('/:id', tenantResolver, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            'DELETE FROM products WHERE id = $1 AND tenant_id = $2 RETURNING *',
            [id, req.tenant_id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Produk tidak ditemukan' });
        }
        res.json({ message: 'Produk berhasil dihapus' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal menghapus produk' });
    }
});

module.exports = router;