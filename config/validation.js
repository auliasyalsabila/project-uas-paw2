const Joi = require('joi');

const emailSchema = Joi.string()
  .trim()
  .lowercase()
  .email({ tlds: { allow: false } })
  .required()
  .label('Email');

const passwordSchema = Joi.string()
  .required()
  .label('Password');

const validationMessages = {
  'object.base': 'Data harus berupa objek',
  'string.base': '{{#label}} harus berupa teks',
  'string.empty': '{{#label}} wajib diisi',
  'string.email': 'Format email tidak valid',
  'string.min': '{{#label}} minimal {{#limit}} karakter',
  'string.max': '{{#label}} maksimal {{#limit}} karakter',
  'any.required': '{{#label}} wajib diisi',
  'object.unknown': 'Field {{#label}} tidak dikenal'
};

const registerSchema = Joi.object({
  nama: Joi.string()
    .trim()
    .required()
    .label('Nama'),
  email: emailSchema,
  password: Joi.string()
    .min(6)
    .max(72)
    .messages({ 'string.max': 'Password maksimal 72 karakter' })
    .required()
    .label('Password')
}).unknown(false).required().messages(validationMessages);

const loginSchema = Joi.object({
  email: emailSchema,
  password: passwordSchema
}).unknown(false).required().messages(validationMessages);

const missingBodySchema = Joi.object()
  .min(1)
  .required()
  .messages({
    'any.required': 'Data wajib diisi',
    'object.base': 'Data wajib diisi',
    'object.min': 'Data wajib diisi'
  });

const validate = (schema, data) => {
  const isEmptyObject = data !== null &&
    typeof data === 'object' &&
    !Array.isArray(data) &&
    Object.keys(data).length === 0;

  if (data === undefined || data === null || isEmptyObject) {
    return missingBodySchema.validate(data);
  }

  return schema.validate(data);
};

exports.validateRegister = (data) => validate(registerSchema, data);
exports.validateLogin = (data) => validate(loginSchema, data);
