const Joi = require('joi');

const createUserSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(50).required(),
    password: Joi.string().min(4).required(),
    role: Joi.string().valid('owner', 'kasir').default('kasir')
});

const updateUserSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(50),
    password: Joi.string().min(4),
    role: Joi.string().valid('owner', 'kasir')
}).min(1);

module.exports = { createUserSchema, updateUserSchema };