// ==========================================
// Rute Laporan
// ==========================================

const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const tenantResolver = require('../middleware/tenantResolver');
const ownerOnly = require('../middleware/ownerOnly');
const validate = require('../validators/validate');
const { productReportQuerySchema, kasirReportQuerySchema } = require('../validators/reportValidator');
// GET /api/reports/daily – laporan penjualan harian
router.get('/daily', tenantResolver, ownerOnly, async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];

        const result = await pool.query(
            `SELECT COUNT(t.id) as total_transaksi,
                    COALESCE(SUM(t.total), 0) as total_pendapatan
             FROM transactions t
             WHERE t.tenant_id = $1
               AND t.dibuat_pada::date = $2::date`,
            [req.tenant_id, today]
        );

        res.json({
            tenant_id: req.tenant_id,
            tanggal: today,
            ringkasan: result.rows[0]
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal mengambil laporan harian' });
    }
});

// GET /api/reports/daily/csv?date=YYYY-MM-DD
router.get('/daily/csv', tenantResolver, ownerOnly, async (req, res) => {
    try {
        const date = req.query.date || new Date().toISOString().split('T')[0];

        const result = await pool.query(
            `SELECT COUNT(t.id)::integer as total_transaksi,
                    COALESCE(SUM(t.total), 0) as total_pendapatan
             FROM transactions t
             WHERE t.tenant_id = $1
               AND t.dibuat_pada::date = $2::date`,
            [req.tenant_id, date]
        );

        const r = result.rows[0];
        let csv = 'Total Transaksi,Total Pendapatan\n';
        csv += `${r.total_transaksi},${r.total_pendapatan}\n`;

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="laporan_harian_${date}.csv"`);
        res.send(csv);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal membuat CSV harian' });
    }
});

// GET /api/reports/products?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
router.get('/products', tenantResolver, ownerOnly, validate(productReportQuerySchema, 'query'), async (req, res) => {
    try {
        // Default: hari ini
        const startDate = req.query.start_date || new Date().toISOString().split('T')[0];
        const endDate = req.query.end_date || new Date().toISOString().split('T')[0];

        const result = await pool.query(
            `SELECT p.id, p.kode_produk, p.nama,
                    COALESCE(SUM(ti.quantity), 0) as total_terjual,
                    COALESCE(SUM(ti.subtotal), 0) as total_pendapatan
             FROM products p
             LEFT JOIN transaction_items ti ON p.id = ti.product_id
             LEFT JOIN transactions t ON ti.transaction_id = t.id
                 AND t.dibuat_pada::date BETWEEN $1::date AND $2::date
             WHERE p.tenant_id = $3
             GROUP BY p.id
             ORDER BY total_terjual DESC`,
            [startDate, endDate, req.tenant_id]
        );

        res.json({
            tenant_id: req.tenant_id,
            periode: { start_date: startDate, end_date: endDate },
            products: result.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal mengambil laporan produk' });
    }
});

// GET /api/reports/kasir?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
router.get('/kasir', tenantResolver, ownerOnly, validate(kasirReportQuerySchema, 'query'), async (req, res) => {
    try {
        const startDate = req.query.start_date || new Date().toISOString().split('T')[0];
        const endDate = req.query.end_date || new Date().toISOString().split('T')[0];

        const result = await pool.query(
            `SELECT u.id, u.username,
                    COUNT(t.id)::integer as total_transaksi,
                    COALESCE(SUM(t.total), 0) as total_penjualan
             FROM users u
             LEFT JOIN transactions t ON u.id = t.user_id
                 AND t.dibuat_pada::date BETWEEN $1::date AND $2::date
             WHERE u.tenant_id = $3
             GROUP BY u.id
             ORDER BY total_penjualan DESC`,
            [startDate, endDate, req.tenant_id]
        );

        res.json({
            tenant_id: req.tenant_id,
            periode: { start_date: startDate, end_date: endDate },
            kasir: result.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal mengambil laporan kasir' });
    }
});

// GET /api/reports/kasir/csv?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
router.get('/kasir/csv', tenantResolver, ownerOnly, validate(kasirReportQuerySchema, 'query'), async (req, res) => {
    try {
        const startDate = req.query.start_date || new Date().toISOString().split('T')[0];
        const endDate = req.query.end_date || new Date().toISOString().split('T')[0];

        const result = await pool.query(
            `SELECT u.username,
                    COUNT(t.id)::integer as total_transaksi,
                    COALESCE(SUM(t.total), 0) as total_penjualan
             FROM users u
             LEFT JOIN transactions t ON u.id = t.user_id
                 AND t.dibuat_pada::date BETWEEN $1::date AND $2::date
             WHERE u.tenant_id = $3
             GROUP BY u.id
             ORDER BY total_penjualan DESC`,
            [startDate, endDate, req.tenant_id]
        );

        let csv = 'Username,Total Transaksi,Total Penjualan\n';
        for (const row of result.rows) {
            csv += `${row.username},${row.total_transaksi},${row.total_penjualan}\n`;
        }

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="laporan_kasir_${startDate}_${endDate}.csv"`);
        res.send(csv);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal membuat CSV kasir' });
    }
});

// GET /api/reports/dashboard – ringkasan hari ini
router.get('/dashboard', tenantResolver, ownerOnly, async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];

        // Total penjualan dan jumlah transaksi
        const ringkasan = await pool.query(
            `SELECT COUNT(t.id)::integer as total_transaksi,
                    COALESCE(SUM(t.total), 0) as total_penjualan
             FROM transactions t
             WHERE t.tenant_id = $1
               AND t.dibuat_pada::date = $2::date`,
            [req.tenant_id, today]
        );

        // Produk terlaris hari ini (top 5)
        const produkTerlaris = await pool.query(
            `SELECT p.kode_produk, p.nama,
                    SUM(ti.quantity) as total_terjual
             FROM transaction_items ti
             JOIN products p ON ti.product_id = p.id
             JOIN transactions t ON ti.transaction_id = t.id
             WHERE t.tenant_id = $1
               AND t.dibuat_pada::date = $2::date
             GROUP BY p.id
             ORDER BY total_terjual DESC
             LIMIT 5`,
            [req.tenant_id, today]
        );

        // Stok menipis (<= 5)
        const stokMenipis = await pool.query(
            `SELECT kode_produk, nama, stok
             FROM products
             WHERE tenant_id = $1
               AND stok <= 5
             ORDER BY stok ASC`,
            [req.tenant_id]
        );

        res.json({
            tenant_id: req.tenant_id,
            tanggal: today,
            ringkasan: ringkasan.rows[0],
            produk_terlaris: produkTerlaris.rows,
            stok_menipis: stokMenipis.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal mengambil dashboard' });
    }
});

// GET /api/reports/products/csv?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
router.get('/products/csv', tenantResolver, ownerOnly, validate(productReportQuerySchema, 'query'), async (req, res) => {
    try {
        const startDate = req.query.start_date || new Date().toISOString().split('T')[0];
        const endDate = req.query.end_date || new Date().toISOString().split('T')[0];

        // Query yang sama dengan laporan produk sebelumnya
        const result = await pool.query(
            `SELECT p.kode_produk, p.nama,
                    COALESCE(SUM(ti.quantity), 0) as total_terjual,
                    COALESCE(SUM(ti.subtotal), 0) as total_pendapatan
             FROM products p
             LEFT JOIN transaction_items ti ON p.id = ti.product_id
             LEFT JOIN transactions t ON ti.transaction_id = t.id
                 AND t.dibuat_pada::date BETWEEN $1::date AND $2::date
             WHERE p.tenant_id = $3
             GROUP BY p.id
             ORDER BY total_terjual DESC`,
            [startDate, endDate, req.tenant_id]
        );

        // Konversi hasil query ke CSV
        const rows = result.rows;
        let csv = 'Kode Produk,Nama,Total Terjual,Total Pendapatan\n'; // header
        for (const row of rows) {
            csv += `${row.kode_produk},"${row.nama}",${row.total_terjual},${row.total_pendapatan}\n`;
        }

        // Set header respons agar browser mengunduh file
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="laporan_produk_${startDate}_${endDate}.csv"`);
        res.send(csv);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Gagal membuat CSV produk' });
    }
});

module.exports = router;