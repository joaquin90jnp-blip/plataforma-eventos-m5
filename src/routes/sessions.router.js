import { Router } from "express";
import {
  placeholder,
  register,
  login,
  current,
  logout,
} from "../controllers/sessions.controller.js";
import { methodNotAllowed } from "../middlewares/methodNotAllowed.js";

const router = Router();
router.get("/", placeholder);
router.all("/", methodNotAllowed(["GET", "HEAD"]));

router.post("/register", register);
router.all("/register", methodNotAllowed(["POST", "HEAD"]));

router.post("/login", login);
router.all("/login", methodNotAllowed(["POST", "HEAD"]));

router.get("/current", current);
router.all("/current", methodNotAllowed(["GET", "HEAD"]));

router.post("/logout", logout);
router.all("/logout", methodNotAllowed(["POST", "HEAD"]));

export default router;
