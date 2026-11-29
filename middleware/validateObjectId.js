const isValidObjectId = (value) =>
  typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

const presentValues = (source, keys) => keys
  .filter((key) => source && Object.prototype.hasOwnProperty.call(source, key))
  .map((key) => source[key]);

const normalizeValues = (source, keys) => {
  keys.forEach((key) => {
    if (source && typeof source[key] === 'string') {
      source[key] = source[key].toLowerCase();
    }
  });
};

const validateObjectId = ({ params = [], query = [], body = [], requiredBody = [] } = {}) =>
  (req, res, next) => {
    const values = [
      ...presentValues(req.params, params),
      ...presentValues(req.query, query),
      ...presentValues(req.body, body),
      ...requiredBody.map((key) => req.body && req.body[key])
    ];

    if (values.some((value) => !isValidObjectId(value))) {
      return res.status(400).json({ message: 'ID tidak valid' });
    }

    normalizeValues(req.params, params);
    normalizeValues(req.query, query);
    normalizeValues(req.body, [...body, ...requiredBody]);
    next();
  };

validateObjectId.isValidObjectId = isValidObjectId;

module.exports = validateObjectId;
