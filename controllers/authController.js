const { promisify } = require('util')
const crypto = require('crypto')
const User = require('./../models/userModels')
const catchAsync = require('./../utils/catchAsync')
const jwt = require('jsonwebtoken')
const AppError = require('./../utils/appError')
const Email = require('./../utils/email')


const signToken = id => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN })
}

const createSendToken = (user, statusCode, res) => {
    const token = signToken(user._id)
    const cookieExpiresDays = parseInt(process.env.JWT_COOKIE_EXPIRES_IN, 10) || 90;
    const cookieOptions = {
        httpOnly: true,
        expires: new Date(Date.now() + cookieExpiresDays * 24 * 60 * 60 * 1000)
    }

    if (process.env.NODE_ENV === 'production') cookieOptions.secure = true

    res.cookie('jwt', token, cookieOptions)

    res.status(statusCode).json({
        status: 'success',
        token,
        data: {
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                photo: user.photo,
                passwordChangedAt: user.passwordChangedAt,
                __v: user.__v
            }
        }
    })
}

exports.signup = catchAsync(async (req, res, next) => {
    if (!req.body) {
        return next(new AppError('Please provide user data in the request body', 400));
    }
    const newUser = await User.create({
        name: req.body.name,
        email: req.body.email,
        role: req.body.role,
        password: req.body.password,
        passwordConfirm: req.body.passwordConfirm,
        photo: req.body.photo,
        passwordChangedAt: Date.now() - 1000 * 60 * 10 // 10 minutes before the token is issued to ensure the password is changed before the token is used
    })

    createSendToken(newUser, 201, res);
})

exports.login = catchAsync(async (req, res, next) => {
    if (!req.body) {
        return next(new AppError('Please provide email and password in the request body', 400));
    }
    const { email, password } = req.body

    if (!email || !password) {
        return next(new AppError('Please provide email and password', 400));
    }

    const normalizedEmail = email.toLowerCase().trim();
    console.log('Login attempt:', {
        providedEmail: email,
        normalizedEmail,
        providedPasswordLength: password.length
    });

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    console.log('User found:', !!user);

    if (!user) {
        return next(new AppError('Incorrect email or password', 401));
    }

    const passwordCorrect = await user.correctPassword(password, user.password);
    console.log('Password correct:', passwordCorrect);

    if (!passwordCorrect) {
        return next(new AppError('Incorrect email or password', 401));
    }

    res.status(200).json({
        status: 'success',
        token: signToken(user._id),
        data: {
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                photo: user.photo,
                passwordChangedAt: user.passwordChangedAt,
                __v: user.__v
            }
        }
    })
})

exports.protect = catchAsync(async (req, res, next) => {
    let token;
    console.log('PROTECT MIDDLEWARE: Checking authorization for:', req.method, req.originalUrl);
    console.log('PROTECT MIDDLEWARE: Authorization header present:', !!req.headers.authorization);
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1]
        console.log('PROTECT MIDDLEWARE: Token extracted (first 10 chars):', token.substring(0, 10) + '...');
    }

    if (!token) {
        console.log('PROTECT MIDDLEWARE: NO TOKEN FOUND - returning 401');
        return next(new AppError('You are not logged in! Please login to get access.', 401))
    }

    const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET)

    const currentUser = await User.findById(decoded.id).select('-password')
    if (!currentUser) {
        return next(new AppError('The user belonging to this token does not longer exists', 401))
    }

    if (await currentUser.changePasswordAfter(decoded.iat)) {
        return next(new AppError('The password changed after the token was issued. Please log in again!', 401))
    }

    req.user = currentUser;

    next()
})

exports.restrictTo = (...roles) => {
    return (req, res, next) => {
        console.log('RESTRICT TO MIDDLEWARE: Allowed roles:', roles);
        console.log('RESTRICT TO MIDDLEWARE: Current user role:', req.user?.role);
        console.log('RESTRICT TO MIDDLEWARE: Current user id:', req.user?._id);
        console.log('RESTRICT TO MIDDLEWARE: Has access?', roles.includes(req.user?.role));
        if (!roles.includes(req.user.role)) {
            return next(new AppError(`You do not have permission to perform this action (you are a ${req.user.role}, need one of: ${roles.join(', ')})`, 403))
        }
        next()
    }
}

exports.forgotPassword = catchAsync(async (req, res, next) => {
    if (!req.body || !req.body.email) {
        return next(new AppError('Please provide your email address', 400));
    }
    // 1. Get user based on POSTed email
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
        return next(new AppError('There is no user with that email address.', 404));
    }

    // 2. Generate the random reset token
    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    try {
        // 3. Send it to user's email
        const resetURL = `${req.protocol}://${req.get('host')}/api/v1/users/resetPassword/${resetToken}`;

        const message = `Forgot your password? Submit a PATCH request with your new password and passwordConfirm to: ${resetURL}.\n\n
        If you didn't forget your password, please ignore this email!`
        await new Email(user, resetURL).sendPasswordReset();

        res.status(200).json({
            status: 'success',
            message: 'Token sent to email!'
        });
    } catch (err) {
        user.passwordResetToken = undefined;
        user.passwordResetTokenExpire = undefined;
        await user.save({ validateBeforeSave: false });

        return next(new AppError('There was an error sending the email. Try again later!', 500));
    }
})

exports.resetPassword = catchAsync(async (req, res, next) => {
    // 0. Validate that password and passwordConfirm are provided
    if (!req.body || !req.body.password || !req.body.passwordConfirm) {
        return next(new AppError('Please provide password and passwordConfirm in the request body', 400));
    }

    // 1. Get user based on the token
    const hashedToken = crypto
        .createHash('sha256')
        .update(req.params.token)
        .digest('hex');

    const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetTokenExpire: { $gt: Date.now() }
    }).select('+passwordResetToken +passwordResetTokenExpire');

    // 2. If token has not expired, and there is user, set the new password
    if (!user) {
        return next(new AppError('Token is invalid or has expired', 400));
    }

    user.password = req.body.password;
    user.passwordConfirm = req.body.passwordConfirm;
    user.passwordResetToken = undefined;
    user.passwordResetTokenExpire = undefined;

    await user.save();

    // 3. Update changedPasswordAt property for the user
    // (this is already done in the pre-save hook!)

    // 4. Log the user in, send JWT
    const token = signToken(user._id);

    createSendToken(user, 200, res)
})

exports.updatePassword = catchAsync(async (req, res, next) => {
    if (!req.body || !req.body.oldPassword || !req.body.password || !req.body.passwordConfirm) {
        return next(new AppError('Please provide oldPassword, password, and passwordConfirm', 400));
    }

    // 1) Get user from collection
    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
        return next(new AppError('User not found', 404));
    }

    // 2) Check if POSTed current password is correct
    if (!(await user.correctPassword(req.body.oldPassword, user.password))) {
        return next(new AppError('Your current password is incorrect', 401));
    }

    // 3) If so, update password
    user.password = req.body.password;
    user.passwordConfirm = req.body.passwordConfirm;
    await user.save();
    // User.findByIdAndUpdate will NOT work as intended!

    // 4) Log user in, send JWT
    createSendToken(user, 200, res)
})

