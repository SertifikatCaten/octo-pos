// ==========================================
// Middleware: Tenant Resolver (dengan JWT + SET RLS)
// ==========================================

const jwt = require('jsonwebtoken');
const pool = require('../config/database'); // ← pool aplikasi (test_kasir)

function tenantResolver(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Token tidak ditemukan' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);

        // Simpan informasi dari token ke request
        req.tenant_id = payload.tenant_id;
        req.user = {
            id: payload.user_id,
            username: payload.username,
            role: payload.role
        };

        // Beri tahu PostgreSQL tenant yang sedang aktif
        // Catatan: SET tidak mendukung parameter $1, jadi kita interpolasi langsung (tenant_id adalah UUID valid)
        pool.query(`SET app.current_tenant_id = '${req.tenant_id}'`)
            .then(() => next())
            .catch(err => next(err));
    } catch (err) {
        return res.status(401).json({ error: 'Token tidak valid' });
    }
}

module.exports = tenantResolver;