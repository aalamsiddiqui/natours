const AppError = require("./../utils/appError");

const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}.`;
  return new AppError(message, 400);
};

const handleJsonWebTokenError = () => {
  return new AppError("Invalid token. Please log in again!", 401);
};

const handleTokenExpiredError = () => {
  return new AppError("Your token has expired! Please log in again.", 401);
};

const handleDuplicateFieldsDB = (err) => {
  // Get field name and value from keyValue (modern Mongoose)
  const field = Object.keys(err.keyValue || {})[0];
  const value =
    err.keyValue?.[field] ||
    err.errmsg?.match(/(["'])(\\?.)*?\1/)?.[0] ||
    "unknown";

  const message = `Duplicate '${field}': '${value}'. Please use another value!`;
  return new AppError(message, 400);
};

const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map((el) => el.message);

  const message = `Invalid input data. ${errors.join(". ")}`;
  return new AppError(message, 400);
};

const sendErrorDev = (err, req, res) => {
  // Log the error for debugging
  console.error("ERROR 💥", err);

  // Set the response status and send the error message
  // API
  if (req.originalUrl.startsWith("/api")) {
    return res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
      stack: err.stack,
    });
  } else {
    // RENDERED WEBSITE
    return res.status(err.statusCode).render("error", {
      title: "Something Went Wrong...!!",
      msg: err.message,
    });
  }
};

const sendErrorProd = (err, req, res) => {
  // A) API
  if (req.originalUrl.startsWith("/api")) {
    // Operational, trusted error: send message to client
    if (err.isOperational) {
      return res.status(err.statusCode).json({
        status: err.status,
        message: err.message,
      });

      // Programming or other unknown error: don't leak error details
    } else {
      // 1) Log error
      console.error("ERROR 💥", err);

      // 2) Send generic message
      return res.status(500).json({
        status: "error",
        message: "Something went very wrong!",
      });
    }
  } else {
    // B) RENDERED WEBSITE
    // Operational, trusted error: send message to client
    if (err.isOperational) {
      return res.status(err.statusCode).render("error", {
        title: "Something Went Wrong...!!",
        msg: err.message,
      });

      // Programming or other unknown error: don't leak error details
    } else {
      // 1) Log error
      console.error("ERROR 💥", err);

      // 2) Send generic message
      return res.status(500).render("error", {
        title: "Something Went Wrong...!!",
        msg: "Please try again later.",
      });
    }
  }
};

const handleError = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err); // Prevent sending headers again
  }
  return process.env.NODE_ENV === "production"
    ? sendErrorProd(err, req, res)
    : sendErrorDev(err, req, res);
};

module.exports = (err, req, res, next) => {
  // console.log(err.stack);

  err.statusCode = err.statusCode || 500;
  err.status = err.status || "error";

  let error = { ...err };
  error.message = err.message;
  error.name = err.name;
  error.code = err.code;
  error.keyValue = err.keyValue;
  error.errmsg = err.errmsg;
  error.errors = err.errors;
  error.path = err.path;
  error.value = err.value;
  error.stack = err.stack; // Keep stack for dev mode

  if (err.name === "CastError") error = handleCastErrorDB(err);
  if (err.code === 11000) error = handleDuplicateFieldsDB(err);
  if (err.name === "ValidationError") error = handleValidationErrorDB(err);
  if (err.name === "JsonWebTokenError") error = handleJsonWebTokenError();
  if (err.name === "TokenExpiredError") error = handleTokenExpiredError();

  if (process.env.NODE_ENV === "development") {
    return sendErrorDev(error, req, res);
  } else if (process.env.NODE_ENV === "production") {
    return sendErrorProd(error, req, res);
  }
  return sendErrorProd(error, req, res);
};
