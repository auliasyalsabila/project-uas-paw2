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
    .required()
    .label('Password')
}).unknown(false).required().messages(validationMessages);

const loginSchema = Joi.object({
  email: emailSchema,
  password: passwordSchema
}).unknown(false).required().messages(validationMessages);

exports.validateRegister = (data) => registerSchema.validate(data);
exports.validateLogin = (data) => loginSchema.validate(data);
