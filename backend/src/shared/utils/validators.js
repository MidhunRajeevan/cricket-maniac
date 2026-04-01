const Joi = require('joi');

const phoneNumber = Joi.string()
  .pattern(/^\+?[1-9]\d{9,14}$/)
  .messages({ 'string.pattern.base': 'Invalid phone number format' });

const email = Joi.string().email().lowercase().trim();

const objectId = Joi.string().uuid({ version: 'uuidv4' });

const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

module.exports = { phoneNumber, email, objectId, paginationSchema };
