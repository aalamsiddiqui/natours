const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: './config.env' });

const DB = process.env.DATABASE.replace(
  '<PASSWORD>',
  process.env.DATABASE_PASSWORD
);

mongoose.connect(DB).then(async () => {
  console.log('Connected to DB.');
  await mongoose.connection.collection('tours').drop();
  console.log('Done — tours collection and its bad index are gone.');
  process.exit();
});