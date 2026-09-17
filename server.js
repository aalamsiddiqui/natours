const dotenv = require('dotenv')
const mongoose = require('mongoose');

process.on('uncaughtException', (err) => {
  console.log(err);
  console.log('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  process.exit(1);
});

dotenv.config({ path: './config.env' })
const app = require('./app')

const DB = (process.env.DATABASE || process.env.DATABASE_LOCAL || 'mongodb://localhost:27017/natours')
  .replace('<PASSWORD>', process.env.DATABASE_PASSWORD || '');

mongoose.connect(DB, {
  connectTimeoutMS: 60000,
  socketTimeoutMS: 60000,
  serverSelectionTimeoutMS: 60000,
  retryWrites: true
})
  .then(() => {
    console.log('DB connection successful!');
  });

// 4) START THE SERVER


const port = process.env.PORT || 3000
const server = app.listen(port, () => {
  console.log(`the app is running on this ${port}....`)
})

process.on('unhandledRejection', (err, promise) => {
  console.log(err);
  console.log('UNHANDLED REJECTION! 💥 Shutting down...');
  server.close(() => {
    process.exit(1);
  });
});
