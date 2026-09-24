const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const Tour = require("./../models/tourModels");
const Booking = require("./../models/bookingModel");
const catchAsync = require("./../utils/catchAsync");
const AppError = require("./../utils/appError");
const factory = require("./handlerFactory");

const getAppUrl = (req) =>
  process.env.APP_URL || `${req.protocol}://${req.get("host")}`;

exports.getCheckoutSession = catchAsync(async (req, res, next) => {
  // 1) Get the currently booked tour
  const tour = await Tour.findById(req.params.tourId);

  // 2) Create checkout session
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    mode: "payment",
    success_url: `${getAppUrl(req)}/`,
    cancel_url: `${getAppUrl(req)}/tour/${tour.slug}`,
    customer_email: req.user.email,
    client_reference_id: req.user.id,
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: Math.round(tour.price * 100),
          product_data: {
            name: `${tour.name} Tour`,
            description: tour.summary,
            images: [`${getAppUrl(req)}/img/tours/${tour.imageCover}`],
          },
        },
        quantity: 1,
      },
    ],
    metadata: {
      tourId: tour.id,
      userId: req.user.id,
    },
  });

  res.status(200).json({
    status: "success",
    session,
  });
});

exports.handleStripeWebhook = async (req, res) => {
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers["stripe-signature"],
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    return res.status(400).send("Invalid webhook signature");
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;

    if (session.payment_status === "paid") {
      const existingBooking = await Booking.findOne({
        stripeSessionId: session.id,
      });

      if (!existingBooking) {
        const { tourId, userId } = session.metadata || {};
        const tour = await Tour.findById(tourId);

        const expectedAmount = tour && Math.round(tour.price * 100);

        if (
          !tour ||
          userId !== session.client_reference_id ||
          session.amount_total !== expectedAmount
        ) {
          return res.status(400).send("Invalid checkout session data");
        }

        try {
          await Booking.create({
            tour: tour.id,
            user: userId,
            price: tour.price,
            paid: true,
            stripeSessionId: session.id,
          });
        } catch (err) {
          if (err.code !== 11000) throw err;
        }
      }
    }
  }

  return res.status(200).json({ received: true });
};

exports.createBooking = factory.createOne(Booking);
exports.getBooking = factory.getOne(Booking);
exports.getAllBookings = factory.getAll(Booking);
exports.updateBooking = factory.updateOne(Booking);
exports.deleteBooking = factory.deleteOne(Booking);
