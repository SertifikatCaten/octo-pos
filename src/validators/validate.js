/**
 * Middleware validasi Joi
 * @param {object} schema - Joi schema
 * @param {'body'|'query'|'params'} property - bagian request yang divalidasi
 */
const validate = (schema, property = 'body') => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req[property], { abortEarly: false });
        if (error) {
            const errors = error.details.map(detail => detail.message);
            return res.status(400).json({ error: 'Validasi gagal', detail: errors });
        }
        // Ganti request body/query/params dengan hasil validasi yang sudah dibersihkan
        req[property] = value;
        next();
    };
};

module.exports = validate;