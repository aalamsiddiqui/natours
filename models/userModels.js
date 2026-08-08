const crypto = require('crypto');
const mongoose = require('mongoose');
const validator = require('validator');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'A user must have a name'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'A user must have an email'],
        unique: true,
        trim: true,
        lowercase: true,
        validate: [validator.isEmail, 'Please provide a valid email address']
    },
    photo: {
        type: String,
        trim: true
    },
    role: {
        type: String,
        default: 'user',
        enum: ['admin', 'user', 'guide', 'lead-guide']
    },
    password: {
        type: String,
        required: [true, 'A user must have a password'],
        trim: true,
        minlength: [8, 'Password must be at least 8 characters'],
        validate: {
            validator: function (val) {
                const hasNumber = /\d/.test(val);
                const hasLowercase = /[a-z]/.test(val);
                console.log(`Password validation for "${val}": length=${val.length}, hasNumber=${hasNumber}, hasLowercase=${hasLowercase}`);
                return hasNumber && hasLowercase;
            },
            message: 'Password must contain at least one lowercase letter and one number'
        },
        select: false
    },
    passwordConfirm: {
        type: String,
        required: [true, 'Please confirm your password'],
        trim: true,
        validate: {
            validator: function (val) {
                return val === this.password;
            },
            message: 'Passwords are not the same'
        }
    },
    passwordChangedAt: {
        type: Date
    },
    passwordResetToken: {
        type: String,
        select: false
    },
    passwordResetTokenExpire: {
        type: Date,
        select: false
    },
    active: {
        type: Boolean,
        default: true,
        select: false
    }

})

// Hash password before saving
userSchema.pre('save', async function () {
    // Only run this function if password was actually modified
    if (!this.isModified('password')) return;

    // Hash the password with cost of 12
    this.password = await bcrypt.hash(this.password, 12);

    // Delete passwordConfirm field
    this.passwordConfirm = undefined;

    // Set passwordChangedAt to now
    this.passwordChangedAt = Date.now() - 1000; // Subtract 1 second to avoid issues with JWT iat
});

userSchema.pre(/^find/, function () {
    this.find({ active: { $ne: false } });
});
userSchema.methods.correctPassword = async function (candidatePassword, userPassword) {
    if (!candidatePassword || !userPassword) {
        console.log('correctPassword called with undefined:', { candidatePassword: !!candidatePassword, userPassword: !!userPassword });
        return false;
    }
    return await bcrypt.compare(candidatePassword, userPassword);
};

userSchema.methods.changePasswordAfter = function (jwtTimestamp) {
    if (this.passwordChangedAt) {
        const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
        console.log({
            passwordChangedAt: this.passwordChangedAt,
            changedTimestamp,
            jwtTimestamp
        });
        return changedTimestamp > jwtTimestamp;
    }

    console.log({
        passwordChangedAt: null,
        changedTimestamp: null,
        jwtTimestamp
    });
    return false;
}

userSchema.methods.createPasswordResetToken = function () {
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Hash and set to user.passwordResetToken
    this.passwordResetToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');

    console.log('Reset Token (plaintext):', resetToken);

    // Set passwordResetTokenExpire to 10 minutes from now
    this.passwordResetTokenExpire = Date.now() + 10 * 60 * 1000;

    return resetToken;
}

const User = mongoose.model('User', userSchema)

module.exports = User
