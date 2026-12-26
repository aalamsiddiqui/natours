const multer = require('multer')
const sharp = require('sharp')
const mongoose = require('mongoose')
const User = require('./../models/userModels')
const catchAsync = require('./../utils/catchAsync')
const AppError = require('./../utils/appError')
const factory = require('./handlerFactory');

const USER_PHOTOS_COLLECTION = 'userPhotos'
const getUserPhotosCollection = () => mongoose.connection.db.collection(USER_PHOTOS_COLLECTION)

// const multerStorage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     cb(null, 'public/img/users')
//   },
//   filename: (req, file, cb) => {
//     // user-id-timestamp.extension
//     const ext = file.originalname.split('.').pop().toLowerCase()
//     cb(null, `user-${req.user.id}-${Date.now()}.${ext}`)
//   }
// })
const multerStorage = multer.memoryStorage()

const multerFilter = (req, file, cb) => {
  const imageMimeType = file.mimetype.startsWith('image/')
  const imageExtension = /\.(jpg|jpeg|png|gif|webp)$/i.test(file.originalname)

  if (imageMimeType || imageExtension) {
    cb(null, true)
  } else {
    cb(new AppError('Not an image! Please upload only images.', 400), false)
  }
}

const upload = multer({
  storage: multerStorage,
  fileFilter: multerFilter
})

exports.uploadUserPhoto = upload.single('photo')

exports.resizeUserPhoto = catchAsync(async (req, res, next) => {
  if (!req.file) return next()

  const filename = `user-${req.user.id}-${Date.now()}.jpeg`
  req.file.filename = filename

  const buffer = await sharp(req.file.buffer)
    .resize(500, 500)
    .toFormat('jpeg')
    .jpeg({ quality: 90 })
    .toBuffer()

  await getUserPhotosCollection().updateOne(
    { _id: filename },
    {
      $set: {
        filename,
        contentType: 'image/jpeg',
        data: buffer,
        updatedAt: new Date()
      }
    },
    { upsert: true }
  )

  next()
})

exports.getUserPhoto = catchAsync(async (req, res, next) => {
  const { filename } = req.params
  if (!filename || !/^user-[a-f0-9]+-\d+\.jpeg$/i.test(filename)) return next()

  const photo = await getUserPhotosCollection().findOne({ _id: filename })
  if (!photo || !photo.data) return next()

  const data = Buffer.isBuffer(photo.data)
    ? photo.data
    : Buffer.from(photo.data.buffer || photo.data)

  res.set('Content-Type', photo.contentType || 'image/jpeg')
  res.set('Cache-Control', 'public, max-age=31536000, immutable')
  res.send(data)
})


const filterObj = (obj, ...allowedFields) => {
  const newObj = {}
  Object.keys(obj).forEach(el => {
    if (allowedFields.includes(el)) newObj[el] = obj[el]
  })
  return newObj
}

exports.getMe = catchAsync(async (req, res, next) => {
  req.params.id = req.user._id
  next()
})

exports.updateMe = catchAsync(async (req, res, next) => {

  // 1) Create error if user POSTs password data
  if (req.body.password || req.body.passwordConfirm) {
    return next(new AppError('This route is not for password updates. Please use /updateMyPassword.', 400))
  }

  // 2) Filtered out unwanted fields names that are not allowed to be updated
  const filteredBody = filterObj(req.body, 'name', 'email', 'photo')
  if (req.file) filteredBody.photo = req.file.filename

  // 3) Update user document
  const user = await User.findByIdAndUpdate(req.user._id, filteredBody, {
    new: true,
    runValidators: true
  })

  if (!user) return next(new AppError('No user found with that ID', 404))

  res.status(200).json({
    status: 'success',
    data: {
      user
    }
  })
})

exports.deleteMe = catchAsync(async (req, res, next) => {
  await User.findByIdAndUpdate(req.user._id, {
    active: false
  })
  res.status(204).json({
    status: 'success',
    data: null
  })
  next()
})

exports.createUser = catchAsync(async (req, res, next) => {
  res.status(500).json({
    status: 'error',
    message: 'This route is not defined ! Please use /signup instead.'
  })
  next()
})


exports.getAllUsers = factory.getAll(User)
exports.getUser = factory.getOne(User)
exports.updateUser = factory.updateOne(User)
exports.deleteUser = factory.deleteOne(User)
