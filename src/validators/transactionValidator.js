const Joi = require('joi');

const createTransactionSchema = Joi.object({
    items: Joi.array().items(
        Joi.object({
            product_id: Joi.string().uuid().required(),
            quantity: Joi.number().integer().min(1).required()
        })
    ).min(1).required().messages({
        'array.min': 'Minimal satu item diperlukan'
    }),
    metode_pembayaran: Joi.string().valid('tunai', 'kartu', 'qris').default('tunai'),
    catatan: Joi.string().max(500).allow('', null)
});

module.exports = { createTransactionSchema };