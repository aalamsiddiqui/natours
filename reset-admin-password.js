const dotenv = require('dotenv');
dotenv.config({ path: './config.env' });

const mongoose = require('mongoose');
const fs = require('fs');
const log = (msg) => {
    fs.appendFileSync('./debug-output.txt', new Date().toISOString() + ': ' + msg + '\n');
    console.log(msg);
};

const User = require('./models/userModels');

const ADMIN_EMAIL = 'admin@gmail.com';
const NEW_PASSWORD = 'password123';

async function run() {
    log('Starting password reset script...');
    try {
        const DB = process.env.DATABASE.replace('<PASSWORD>', process.env.DATABASE_PASSWORD);
        log('Connecting to DB: ' + DB.substring(0, 40) + '...');
        await mongoose.connect(DB, { serverSelectionTimeoutMS: 10000 });
        log('DB connected!');

        let user = await User.findOne({ email: ADMIN_EMAIL });
        if (user) {
            log('Found user: ' + user.name + ' - updating password...');
            user.password = NEW_PASSWORD;
            user.passwordConfirm = NEW_PASSWORD;
            await user.save();
            log('Password UPDATED!');
        } else {
            log('No user found - creating admin user...');
            user = await User.create({
                name: 'Admin User',
                email: ADMIN_EMAIL,
                role: 'admin',
                password: NEW_PASSWORD,
                passwordConfirm: NEW_PASSWORD,
                passwordChangedAt: Date.now() - 1000 * 60 * 10
            });
            log('Admin user CREATED!');
        }
        log('\n====================================');
        log('LOGIN CREDENTIALS:');
        log(`  Email:    ${ADMIN_EMAIL}`);
        log(`  Password: ${NEW_PASSWORD}`);
        log('====================================\n');
    } catch (err) {
        log('ERROR: ' + err.message);
        log(err.stack);
    } finally {
        await mongoose.connection.close();
        process.exit(0);
    }
}

run();
