// ==========================================
// Rute Transaksi
// ==========================================

const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const tenantResolver = require('../middleware/tenantResolver');
const validate = require('../validators/validate');
const { createTransactionSchema } = require('../validators/transactionValidator');

// POST /api/transactions – buat transaksi
router.post('/', tenantResolver, validate(createTransactionSchema), async (req, res) => {
    const client = await pool.connect();
    try {
        const { items, metode_pembayaran, catatan } = req.body;

        await client.query('BEGIN');

        let total = 0;
        const itemRecords = [];

        // Validasi stok & hitung subtotal
        for (const item of items) {
            const productResult = await client.query(
                'SELECT * FROM products WHERE id = $1 AND tenant_id = $2 FOR UPDATE',
                [item.product_id, req.tenant_id]
            );
            if (productResult.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: `Produk dengan ID ${item.product_id} tidak ditemukan` });
            }

            const product = productResult.rows[0];
            if (product.stok < item.quantity) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: `Stok ${product.nama} tidak mencukupi` });
            }

            const subtotal = parseFloat(product.harga) * item.quantity;
            total += subtotal;
            itemRecords.push({ product, quantity: item.quantity, subtotal });
        }

        // Insert transaksi
        const transResult = await client.query(
            `INSERT INTO transactions (tenant_id, user_id, total, metode_pembayaran, catatan)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [req.tenant_id, req.user.id, total, metode_pembayaran, catatan]
        );
        const transaction = transResult.rows[0];

        // Insert item & kurangi stok
        for (const item of itemRecords) {
            await client.query(
    `INSERT INTO transaction_items (transaction_id, product_id, quantity, harga_satuan)
     VALUES ($1, $2, $3, $4)`,
    [transaction.id, item.product.id, item.quantity, item.product.harga]
);
            await client.query(
                'UPDATE products SET stok = stok - $1 WHERE id = $2',
                [item.quantity, item.product.id]
            );
        }

        await client.query('COMMIT');

        res.status(201).json({
            message: 'Transaksi berhasil',
            transaction: {
                id: transaction.id,
                total: transaction.total,
                metode_pembayaran: transaction.metode_pembayaran,
                catatan: transaction.catatan,
                jumlah_item: itemRecords.length
            }
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'Gagal membuat transaksi' });
    } finally {
        client.release();
    }
});

// GET /api/transactions – riwayat transaksi
router.get('/', tenantResolver, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT t.*, u.username as kasir
             FROM transactions t
             JOIN users u ON t.user_id = u.id
             WHERE t.tenant_id = $1
             ORDER BY t.dibuat_pada DESC
             LIMIT 50`,
            [req.tenant_id]
        );
        res.json({ tenant_id: req.tenant_id, transactions: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal mengambil transaksi' });
    }
});

// GET /api/transactions/:id – detail transaksi
router.get('/:id', tenantResolver, async (req, res) => {
    try {
        const { id } = req.params;
        const transResult = await pool.query(
            `SELECT t.*, u.username as kasir
             FROM transactions t
             JOIN users u ON t.user_id = u.id
             WHERE t.id = $1 AND t.tenant_id = $2`,
            [id, req.tenant_id]
        );
        if (transResult.rows.length === 0) {
            return res.status(404).json({ error: 'Transaksi tidak ditemukan' });
        }

        const itemsResult = await pool.query(
            `SELECT ti.*, p.nama as nama_produk, p.kode_produk
             FROM transaction_items ti
             JOIN products p ON ti.product_id = p.id
             WHERE ti.transaction_id = $1`,
            [id]
        );

        res.json({
            transaction: transResult.rows[0],
            items: itemsResult.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal mengambil detail transaksi' });
    }
});

module.exports = router;