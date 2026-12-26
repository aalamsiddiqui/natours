const mongoose = require("mongoose");

let connectionPromise;

module.exports = () => {
  const databaseUrl =
    process.env.DATABASE ||
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    (process.env.NODE_ENV !== "production" && process.env.DATABASE_LOCAL);

  if (!databaseUrl) {
    return Promise.reject(
      new Error(
        "DATABASE, MONGODB_URI, or MONGO_URI must be set for the deployed application.",
      ),
    );
  }

  if (mongoose.connection.readyState === 1) {
    return Promise.resolve(mongoose.connection);
  }

  if (!connectionPromise) {
    const databaseUri = databaseUrl.replace(
      "<PASSWORD>",
      process.env.DATABASE_PASSWORD || "",
    );

    connectionPromise = mongoose
      .connect(databaseUri, {
        connectTimeoutMS: 60000,
        socketTimeoutMS: 60000,
        serverSelectionTimeoutMS: 60000,
        retryWrites: true,
      })
      .catch((error) => {
        connectionPromise = undefined;
        throw error;
      });
  }

  return connectionPromise;
};
