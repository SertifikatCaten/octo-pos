function ownerOnly(req, res, next) {
    if (req.user && req.user.role === 'owner') {
        next();
    } else {
        res.status(403).json({ error: 'Akses ditolak. Hanya owner yang diizinkan.' });
    }
}

module.exports = ownerOnly;