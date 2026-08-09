const fs = require("fs")
const dotenv = require('dotenv')
dotenv.config({ path: './config.env' })

const app = require('./../../app')
const mongoose = require('mongoose');
const Tour = require('./../../models/tourModels')
const User = require('./../../models/userModels')
const Review = require('./../../models/reviewModels')

const DB = process.env.DATABASE.replace(
    '<PASSWORD>',
    process.env.DATABASE_PASSWORD
);

mongoose.connect(DB)
    .then(() => {
        console.log('DB connection successful!');
    });

// READ JSON FILE

const tours = JSON.parse(fs.readFileSync(`${__dirname}/tours.json`, 'utf-8'))
const users = JSON.parse(fs.readFileSync(`${__dirname}/users.json`, 'utf-8'))
const reviews = JSON.parse(fs.readFileSync(`${__dirname}/reviews.json`, 'utf-8'))

// IMPORT DATA INTO DB


const importData = async () => {
    try {
        await Tour.create(tours)
        await User.create(users, { validateBeforeSave: false })
        await Review.create(reviews)
        console.log('Data Successfully Loaded!!!👍🏻')
    } catch (err) {
        console.log(err)
    }
    process.exit()
}


// DELETE ALL DATA TO DB

const deleteData = async () => {
    try {
        await Tour.deleteMany()
        await User.deleteMany()
        await Review.deleteMany()
        console.log('Data Successfully Deleted!!!👍🏻')
    } catch (err) {
        console.log(err)
    }
    process.exit()
}

if (process.argv[2] === '--import') {
    importData()
} else if (process.argv[2] === '--delete') {
    deleteData()
}

