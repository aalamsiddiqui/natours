const mongoose = require('mongoose')
const slugify = require('slugify')
const User = require('./userModels')


const tourSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'A tour must have a name'],
        unique: true,
        trim: true
    },
    slug: {
        type: String,
        unique: true,
        lowercase: true
    },
    duration: {
        type: Number,
        required: [true, 'A tour must have a duration']
    },
    maxGroupSize: {
        type: Number,
        required: [true, 'A tour must have a group size']
    },
    difficulty: {
        type: String,
        required: [true, 'A tour must have a difficulty'],
        enum: {
            values: ['easy', 'medium', 'difficult'],
            message: 'Difficulty is either: easy, medium, difficult'
        }
    },
    ratingsAverage: {
        type: Number,
        default: 4.5,
        min: [1, 'Rating must be above 1.0'],
        max: [5, 'Rating must be below 5.0'],
        set: val => Math.round(val * 10) / 10 // 4.6666, 46.666, 47, 4.7
    },
    ratingsQuantity: {
        type: Number,
        default: 0
    },
    price: {
        type: Number,
        required: [true, 'A tour must have a price']
    },
    priceDiscount: Number,
    summary: {
        type: String,
        trim: true,
        required: [true, 'A tour must have a description']
    },
    description: {
        type: String,
        trim: true
    },
    imageCover: {
        type: String,
        required: [true, 'A tour must have a Cover Image']
    },
    images: [String],
    createdAt: {
        type: Date,
        default: Date.now(),
        select: false
    },
    startDates: [Date],
    secretTour: {
        type: Boolean,
        select: false
    },
    startLocation: {
        type: {
            type: String,
            default: 'Point'
        },
        coordinates: [Number],
        geometry: {
            type: {
                type: String,
                default: 'Point'
            },
            coordinates: [Number]
        }
    },
    locations: [
        {
            type: {
                type: String,
                default: 'Point'
            },
            coordinates: {
                type: [Number],
                required: true
            },
            geometry: {
                type: {
                    type: String,
                    default: 'Point'
                },
                coordinates: {
                    type: [Number],
                    required: true
                }
            },
            address: String,
            description: String,
            day: Number
        }
    ],

    guides: [
        {
            type: mongoose.Schema.ObjectId,
            ref: 'User'
        }
    ]

},
    {
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

tourSchema.index({ price: 1, ratingsAverage: -1 });
tourSchema.index({ slug: 1 });
tourSchema.index({ startLocation: '2dsphere' });

tourSchema.virtual('durationWeeks').get(function () {
    return this.duration / 7;
});

// VIRTUAL POPULATE
tourSchema.virtual('reviews',
    {
        ref: 'Review',
        foreignField: 'tour',
        localField: '_id'
    }
)


tourSchema.pre('save', function () {
    this.slug = slugify(this.name, { lower: true, remove: /[^\w-]+/g });

});

tourSchema.pre('save', async function () {
    const guidesPromises = this.guides.map(async id => await User.findById(id));
    this.guides = await Promise.all(guidesPromises);

});

tourSchema.pre(/^find/, function () {
    this.populate({
        path: 'guides',
        select: '-__v -passwordChangedAt'
    });
    ;
});

tourSchema.post(/^find/, function (docs) {
    console.log(`Query took: ${Date.now() - this.start} milliseconds`);
});

// AGGREGATION MIDDLEWARE
tourSchema.pre('aggregate', function () {
    this.start = Date.now();
    ;
});

tourSchema.post('aggregate', function (docs) {
    console.log(`Query took: ${Date.now() - this.start} milliseconds`);
});

const Tour = mongoose.model('Tour', tourSchema)

module.exports = Tour
