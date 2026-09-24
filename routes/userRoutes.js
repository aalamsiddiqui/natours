const express = require("express");
const userController = require("./../controllers/userController");
const authController = require("./../controllers/authController");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many authentication attempts, please try again later.",
});

router.post("/signup", authLimiter, authController.signup);
router.post("/login", authLimiter, authController.login);
router.get("/logout", authController.logout);

router.post("/forgotPassword", authLimiter, authController.forgotPassword);
router.patch(
  "/resetPassword/:token",
  authLimiter,
  authController.resetPassword,
);

router.patch(
  "/updateMyPassword",
  authController.protect,
  authController.updatePassword,
);

router.get(
  "/me",
  authController.protect,
  userController.getMe,
  userController.getUser,
);
router.patch(
  "/updateMe",
  authController.protect,
  userController.uploadUserPhoto,
  userController.resizeUserPhoto,
  userController.updateMe,
);
router.delete("/deleteMe", authController.protect, userController.deleteMe);

// All routes below this are protected and restricted to admins only!
router.use(authController.protect, authController.restrictTo("admin"));

router
  .route("/")
  .get(userController.getAllUsers)
  .post(userController.createUser);

router
  .route("/:id")
  .get(userController.getUser)
  .patch(userController.updateUser)
  .delete(userController.deleteUser);

module.exports = router;
