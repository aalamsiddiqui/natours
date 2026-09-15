const Tour = require('./../models/tourModels')
const User = require('./../models/userModels')
const Booking = require('./../models/bookingModel')
const catchAsync = require('./../utils/catchAsync')
const AppError = require('./../utils/appError')
const slugify = require('slugify')

const createSlug = name => slugify(name, { lower: true, remove: /[^\w-]+/g })

exports.getOverview = catchAsync(async (req, res, next) => {

  const tours = (await Tour.find()).map(tour => {
    const tourData = tour.toObject()
    tourData.slug = tourData.slug || createSlug(tourData.name)
    return tourData
  })


  res.status(200).render('overview', {
    'title': "All Tours",
    tours
  })
})

exports.getTour = catchAsync(async (req, res, next) => {
  if (!req.params.slug || req.params.slug === 'undefined') {
    return res.redirect('/')
  }

  let tour = await Tour.findOne({ slug: req.params.slug }).populate({
    path: 'reviews',
    fields: 'review rating user'
  }).populate({
    path: 'guides',
    fields: 'name photo role',
  })

  if (!tour) {
    const legacyTours = await Tour.find().populate({
      path: 'reviews',
      fields: 'review rating user'
    }).populate({
      path: 'guides',
      fields: 'name photo role',
    })
    tour = legacyTours.find(item => createSlug(item.name) === req.params.slug)
  }

  if (!tour) {
    return next(new AppError(`No tour found with the slug '${req.params.slug}'.`, 404))
  }

  res.status(200).render('tour', {
    'title': `${tour.name} Tour`,
    tour
  })
})


exports.getLoginForm = (req, res) => {
  res.status(200).render('login', {
    'title': "Log into your account"
  })
}

exports.getSignupForm = (req, res) => {
  res.status(200).render('signup', {
    'title': "Create your account"
  })
}

exports.getAccount = (req, res) => {
  res.status(200).render('account', {
    'title': "Your account"
  })
}

exports.getMyTours = catchAsync(async (req, res, next) => {
  // 1) Find all bookings
  const bookings = await Booking.find({ user: req.user.id });

  // 2) Find tours with the returned IDs
  const tourIDs = bookings.map(el => el.tour);
  const tours = await Tour.find({ _id: { $in: tourIDs } });

  res.status(200).render('overview', {
    title: 'My Tours',
    tours
  });
})

exports.updateUserData = catchAsync(async (req, res, next) => {
  const updatedUser = await User.findByIdAndUpdate(
    req.user.id,
    {
      name: req.body.name,
      email: req.body.email
    },
    {
      new: true,
      runValidators: true
    }
  )

  res.status(200).render('account', {
    'title': "Your account",
    user: updatedUser
  })
})