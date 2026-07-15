const Joi = require('joi');

const productSchema = Joi.object({
    kode_produk: Joi.string().max(50).required(),
    nama: Joi.string().max(200).required(),
    harga: Joi.number().integer().min(0).required(),
    stok: Joi.number().integer().min(0).required(),
    kategori: Joi.string().optional().allow('', null),
    gambar: Joi.string().optional().allow('', null)
});

const updateProductSchema = Joi.object({
    kode_produk: Joi.string().max(50).optional(),
    nama: Joi.string().max(200).optional(),
    harga: Joi.number().integer().min(0).optional(),
    stok: Joi.number().integer().min(0).optional(),
    kategori: Joi.string().optional().allow('', null),
    gambar: Joi.string().optional().allow('', null)
}).min(1).messages({
    'object.min': 'Minimal satu field harus diisi untuk update'
});

module.exports = { productSchema, updateProductSchema };