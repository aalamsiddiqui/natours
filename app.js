const path = require("path");
const express = require("express");
const morgan = require("morgan");
const AppError = require("./utils/appError");
const globalErrorHandler = require("./controllers/errorController");
const rateLimit = require("express-rate-limit");
const tourRouter = require("./routes/tourRoutes");
const userRouter = require("./routes/userRoutes");
const reviewRouter = require("./routes/reviewRoutes");
const bookingRouter = require("./routes/bookingRoutes");
const bookingController = require("./controllers/bookingController");
const viewRouter = require("./routes/viewRoutes");
const connectDatabase = require("./utils/connectDatabase");

const compression = require("compression");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const mongoSanitize = require("./utils/mongoSanitize");
const xssClean = require("./utils/xssClean");
const hpp = require("hpp");
const { inject } = require("@vercel/analytics");

const app = express();

// Initialize Vercel Analytics
inject({ mode: process.env.NODE_ENV === "production" ? "production" : "development" });

app.set("trust proxy", 1);
app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));

// Express 5 default query parser does NOT support nested bracket params
// like ?duration[gte]=7. Use the 'extended' (qs) parser so that
// ?duration[gte]=7&duration[lte]=10 becomes { duration: { gte, lte } }.
app.set("query parser", "extended");

// Serving static files
app.use(express.static(path.join(__dirname, "public")));

// Set security HTTP headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "https://api.mapbox.com",
          "https://js.stripe.com",
          "https://cdn.vercel-insights.com",
        ],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://api.mapbox.com",
          "https://fonts.googleapis.com",
        ],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:", "https://*.mapbox.com"],
        connectSrc: [
          "'self'",
          "https://api.mapbox.com",
          "https://*.mapbox.com",
          "https://api.stripe.com",
          "https://*.vercel-insights.com",
        ],
        frameSrc: [
          "'self'",
          "https://js.stripe.com",
          "https://hooks.stripe.com",
        ],
        workerSrc: ["'self'", "blob:"],
        childSrc: ["'self'", "blob:"],
      },
    },
  }),
);

app.post(
  "/api/v1/bookings/webhook",
  express.raw({ type: "application/json" }),
  bookingController.handleStripeWebhook,
);

app.use(express.json());
// 1) MIDDLEWARES
// 1.1) Development logging
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// 2) Rate Limiting
const limiter = rateLimit({
  max: 100,
  windowMs: 60 * 60 * 1000,
  message: "Too many requests from this IP, please try again in an hour!",
});
app.use("/api", limiter);

// Body parser, reading data from body into req.body
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(cookieParser());

// data sanitization against NoSQL query injection
app.use(mongoSanitize);

// data sanitization against XSS
app.use(xssClean);

// Prevent parameter pollution
app.use(
  hpp({
    whitelist: [
      "duration",
      "ratingsQuantity",
      "ratingsAverage",
      "maxGroup",
      "difficulty",
      "price",
    ],
  }),
);

app.use(compression());

app.use((req, res, next) => {
  req.requestTime = new Date().toISOString();
  // console.log(req.cookies)
  next();
});

// 3) ROUTES

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Vercel server is working",
  });
});

// Chrome DevTools requests this optional file automatically.
app.get("/.well-known/appspecific/com.chrome.devtools.json", (req, res) => {
  res.status(204).end();
});

app.use((req, res, next) => {
  connectDatabase()
    .then(() => next())
    .catch(next);
});

app.use("/", viewRouter);
app.use("/api/v1/tours", tourRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/reviews", reviewRouter);
app.use("/api/v1/bookings", bookingRouter);

app.use((req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

app.use(globalErrorHandler);
module.exports = app;

// the above code sets up an Express application with various middlewares for security, logging, and request handling. It defines routes for tours, users, and reviews, and includes error handling for undefined routes. The application is configured to parse JSON requests, sanitize data against NoSQL injection and XSS attacks, and prevent parameter pollution.
