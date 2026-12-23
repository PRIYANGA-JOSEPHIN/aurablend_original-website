const { Prisma } = require("@prisma/client");
const { isProd } = require("../config/env");

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") [status, message] = [409, "Record already exists"];
    else if (err.code === "P2025") [status, message] = [404, "Record not found"];
  }

  if (err.type === "entity.parse.failed") [status, message] = [400, "Invalid JSON body"];

  if (status >= 500) {
    console.error(err);
    if (isProd) message = "Something went wrong";
  }

  res.status(status).json({
    success: false,
    message,
    ...(err.errors && { errors: err.errors })
  });
};
