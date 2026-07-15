const Joi = require('joi');

const productReportQuerySchema = Joi.object({
    start_date: Joi.date().iso().messages({
        'date.format': 'Format start_date harus YYYY-MM-DD'
    }),
    end_date: Joi.date().iso().messages({
        'date.format': 'Format end_date harus YYYY-MM-DD'
    })
});

const kasirReportQuerySchema = Joi.object({
    start_date: Joi.date().iso().messages({
        'date.format': 'Format start_date harus YYYY-MM-DD'
    }),
    end_date: Joi.date().iso().messages({
        'date.format': 'Format end_date harus YYYY-MM-DD'
    })
});

module.exports = { productReportQuerySchema, kasirReportQuerySchema };