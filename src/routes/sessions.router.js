import { Router } from "express";
import passport from "passport";
import {
  placeholder,
  register,
  login,
  current,
  logout,
} from "../controllers/sessions.controller.js";
import { auth } from "../middlewares/auth.middleware.js";
import { methodNotAllowed } from "../middlewares/methodNotAllowed.js";

const router = Router();
router.get("/", placeholder);
router.all("/", methodNotAllowed(["GET", "HEAD"]));

router.post(
  "/register",
  passport.authenticate("register", { session: false }),
  register,
);
router.all("/register", methodNotAllowed(["POST", "HEAD"]));

router.post(
  "/login",
  passport.authenticate("login", { session: false }),
  login,
);
router.all("/login", methodNotAllowed(["POST", "HEAD"]));

router.get("/current", auth, current);
router.all("/current", methodNotAllowed(["GET", "HEAD"]));

// Logout no pasa por Passport: solo elimina la cookie.
router.post("/logout", logout);
router.all("/logout", methodNotAllowed(["POST", "HEAD"]));

export default router;
