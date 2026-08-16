console.log('CONTROLLER LOADED')
const Tour = require('./../models/tourModels')
const catchAsync = require('./../utils/catchAsync')
const AppError = require('./../utils/appError')
const factory = require('./handlerFactory')

exports.aliasTopTours = catchAsync(async (req, res, next) => {
    // NOTE: In Express 5, req.query is a read-only getter, so we can't replace the whole object
    // We must clear existing properties and set new ones on the existing object!
    Object.keys(req.query).forEach(key => delete req.query[key]);
    req.query.limit = '5';
    req.query.sort = '-ratingsAverage,price';
    req.query.fields = 'name,price,ratingsAverage,summary,difficulty';
    console.log('ALIAS MIDDLEWARE:', req.query)
    next()
})


exports.getAllTours = factory.getAll(Tour)
exports.getTour = factory.getOne(Tour, { path: 'reviews' })
exports.updateTour = factory.updateOne(Tour)
exports.createTour = factory.createOne(Tour)
exports.deleteTour = factory.deleteOne(Tour)


exports.getTourStats = catchAsync(async (req, res, next) => {

    const stats = await Tour.aggregate([
        {
            $match: { ratingsAverage: { $gte: 4.5 } }
        },
        {
            $group: {
                _id: null,
                avgRating: { $avg: '$ratingsAverage' },
                avgPrice: { $avg: '$price' },
                minPrice: { $min: '$price' },
                maxPrice: { $max: '$price' }
            }
        }
    ])

    res.status(200).json({
        status: 'success',
        data: { stats }
    });
    next()
})

exports.getMonthlyPlan = catchAsync(async (req, res, next) => {
    const year = req.query.year || new Date().getFullYear()
    const month = req.query.month || new Date().getMonth() + 1
    const tours = await Tour.aggregate([
        {
            $match: {
                start: { $gte: `${year}-01-01` },
                start: { $lte: `${year}-${12}-31` }
            }
        },
        {
            $group: {
                _id: { month: { $month: '$start' } },
                tours: { $sum: 1 }
            }
        }
    ])
    res.status(200).json({
        status: 'success',
        data: { tours }
    });
    next()
})

// /tours-within/:distance/center/:latlng/unit/:unit
// /tours-within/400/center/34.095669,-118.096404/unit/mi
exports.getToursWithin = catchAsync(async (req, res, next) => {
    const { distance, latlng, unit } = req.params;
    const [lat, lng] = latlng.split(',');

    const radius = unit === 'mi' ? distance / 3963.2 : distance / 6378.1;

    if (!lat || !lng) {
        return next(new AppError('Please provide latitude and longitude in the format lat,lng.', 400));
    }

    const tours = await Tour.find({ startLocation: { $geoWithin: { $centerSphere: [[lng, lat], radius] } } });

    res.status(200).json({
        status: 'success',
        results: tours.length,
        data: {
            data: tours
        }
    });
    next()
})

exports.getDistances = catchAsync(async (req, res, next) => {
    const { latlng, unit } = req.params;
    const [lat, lng] = latlng.split(',');

    const multiplier = unit === 'mi' ? 0.000621371 : 0.001;

    if (!lat || !lng) {
        return next(new AppError('Please provide latitude and longitude in the format lat,lng.', 400));
    }

    const distances = await Tour.aggregate([
        {
            $geoNear: {
                near: {
                    type: 'Point',
                    coordinates: [lng * 1, lat * 1]
                },
                distanceField: 'distance',
                distanceMultiplier: multiplier
            }
        },
        {
            $project: {
                distance: 1,
                name: 1
            }
        }
    ]);
    res.status(200).json({
        status: 'success',
        data: {
            data: distances
        }
    });
})

