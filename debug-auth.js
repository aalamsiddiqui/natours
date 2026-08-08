const dotenv = require('dotenv');
dotenv.config({ path: './config.env' });

const mongoose = require('mongoose');
const validator = require('validator');
const bcrypt = require('bcryptjs');
const User = require('./models/userModels');

const TEST_EMAIL = 'admin@gmail.com';
const TEST_PASSWORD = 'admin123';
const NEW_PASSWORD = 'Admin1234';

async function main() {
    console.log('=== AUTH DEBUG SCRIPT ===');
    console.log('1. Testing password validation rules...');
    
    const isStrong = validator.isStrongPassword(TEST_PASSWORD, {
        minLength: 8,
        minLowercase: 1,
        minUppercase: 0,
        minNumbers: 1,
        minSymbols: 0
    });
    console.log(`   Password "${TEST_PASSWORD}" strong? ${isStrong}`);

    const isNewStrong = validator.isStrongPassword(NEW_PASSWORD, {
        minLength: 8,
        minLowercase: 1,
        minUppercase: 0,
        minNumbers: 1,
        minSymbols: 0
    });
    console.log(`   Password "${NEW_PASSWORD}" strong? ${isNewStrong}`);

    console.log('\n2. Connecting to DB...');
    const DB = process.env.DATABASE.replace('<PASSWORD>', process.env.DATABASE_PASSWORD);
    await mongoose.connect(DB);
    console.log('   Connected!');

    console.log('\n3. Looking for user...');
    const user = await User.findOne({ email: TEST_EMAIL });
    if (user) {
        console.log('   User FOUND:', { id: user._id, name: user.name, email: user.email });
        console.log('   User fields that exist:', Object.keys(user.toObject()));
        
        console.log('\n4. Checking password hashes...');
        const userWithPass = await User.findOne({ email: TEST_EMAIL }).select('+password');
        if (userWithPass && userWithPass.password) {
            console.log('   Password hash exists:', !!userWithPass.password);
            const matchTest = await bcrypt.compare(TEST_PASSWORD, userWithPass.password);
            console.log(`   "${TEST_PASSWORD}" matches? ${matchTest}`);
            const matchNew = await bcrypt.compare(NEW_PASSWORD, userWithPass.password);
            console.log(`   "${NEW_PASSWORD}" matches? ${matchNew}`);
        } else {
            console.log('   WARNING: User has no password field selected!');
        }
    } else {
        console.log(`   No user found with email "${TEST_PASSWORD}"!`);
    }

    console.log('\n5. Resetting admin user password to "Admin1234"...');
    const userToUpdate = await User.findOne({ email: TEST_EMAIL });
    if (!userToUpdate) {
        console.log('   No admin user found! Creating one now...');
        const newAdmin = await User.create({
            name: 'Admin User',
            email: TEST_EMAIL,
            role: 'admin',
            password: NEW_PASSWORD,
            passwordConfirm: NEW_PASSWORD,
            passwordChangedAt: Date.now() - 1000 * 60 * 10
        });
        console.log('   New admin user created!');
    } else {
        console.log('   Updating password...');
        userToUpdate.password = NEW_PASSWORD;
        userToUpdate.passwordConfirm = NEW_PASSWORD;
        await userToUpdate.save();
        console.log('   Password updated successfully!');
    }

    console.log('\n=== DONE! ===');
    console.log('Try logging in with:');
    console.log(`  Email: ${TEST_EMAIL}`);
    console.log(`  Password: ${NEW_PASSWORD}`);

    process.exit(0);
}

main().catch(err => {
    console.error('ERROR:', err);
    process.exit(1);
});
