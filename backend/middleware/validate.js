const AppError = require("../utils/AppError");

// Validates req.body (or req.query) against a zod schema; cleaned data -> req.body / req.valid
const validate = (schema, source = "body") => (req, res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const errors = result.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message
    }));
    throw new AppError("Validation failed", 400, errors);
  }

  if (source === "body") req.body = result.data;
  else req.valid = result.data; // validated query/params
  next();
};

module.exports = validate;
