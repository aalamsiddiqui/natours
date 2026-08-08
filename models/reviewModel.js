const mongoose = require('mongoose');


const reviewSchema = new mongoose.Schema({
    review: {
        type: String,
        required: [true, 'A review must have a review']
    },
    rating: {
        type: Number,
        required: [true, 'A review must have a rating'],
        min: 1,
        max: 5
    },
    createdAt: {
        type: Date,
        default: Date.now(),
        select: false
    },
    tour: {
        type: mongoose.Schema.ObjectId,
        ref: 'Tour',
        required: [true, 'A review must belong to a tour']
    },
    user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: [true, 'A review must belong to a user']
    }

},
    {
        toJSON: {
            virtuals: true
        }
    },
    {
        toObject: {
            virtuals: true
        }
    }
);

// reviewSchema.pre(/^find/, function (){
//     this.populate({
//         path: 'tour',
//         select: 'name price duration difficulty'
//            }).populate({
//         path: 'user',
//         select: 'name photo'
//     });
// })

reviewSchema.pre(/^find/, function (){
    this.populate({
        path: 'user',
        select: 'name photo'
    });
})



const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;