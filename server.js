const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");

process.on("uncaughtException", (err) => {
  console.log(err);
  console.log("UNCAUGHT EXCEPTION! 💥 Shutting down...");
  process.exit(1);
});

dotenv.config({ path: path.join(__dirname, "config.env") });

const port = Number.parseInt(process.env.PORT, 10) || 8080;
let server;
const isProduction = process.env.NODE_ENV === "production";
const databaseUrl =
  process.env.DATABASE || (!isProduction && process.env.DATABASE_LOCAL);
const requiredEnvironmentVariables = ["JWT_SECRET", "STRIPE_SECRET_KEY"];

if (isProduction) {
  requiredEnvironmentVariables.push(
    "APP_URL",
    "STRIPE_WEBHOOK_SECRET",
    "EMAIL_HOST",
    "SENDGRID_USERNAME",
    "SENDGRID_PASSWORD",
    "SENDGRID_FROM_EMAIL",
  );
}

if (!databaseUrl) {
  throw new Error(
    "DATABASE must be set. Production deployments cannot use a local database.",
  );
}

if (isProduction && /localhost|127\.0\.0\.1/.test(databaseUrl)) {
  throw new Error(
    "DATABASE must point to a hosted MongoDB instance in production.",
  );
}

const missingEnvironmentVariables = requiredEnvironmentVariables.filter(
  (name) => !process.env[name],
);

if (missingEnvironmentVariables.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingEnvironmentVariables.join(", ")}`,
  );
}

const app = require("./app");

const DB = databaseUrl.replace(
  "<PASSWORD>",
  process.env.DATABASE_PASSWORD || "",
);

mongoose
  .connect(DB, {
    connectTimeoutMS: 60000,
    socketTimeoutMS: 60000,
    serverSelectionTimeoutMS: 60000,
    retryWrites: true,
  })
  .then(() => {
    console.log("DB connection successful!");
    server = app.listen(port, "0.0.0.0", () => {
      console.log(`The app is running on port ${port}.`);
    });
    server.keepAliveTimeout = 120000;
    server.headersTimeout = 120000;
  })
  .catch((error) => {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  });

// 4) START THE SERVER

process.on("unhandledRejection", (err, promise) => {
  console.log(err);
  console.log("UNHANDLED REJECTION! 💥 Shutting down...");
  if (!server) process.exit(1);
  server.close(() => {
    process.exit(1);
  });
});
