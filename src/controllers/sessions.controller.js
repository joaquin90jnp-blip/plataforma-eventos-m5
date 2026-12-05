import {
  loginUser,
  registerUser,
} from "../services/sessions.service.js";
import { auth, AUTH_COOKIE } from "../middlewares/auth.middleware.js";
import { env } from "../config/env.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const COOKIE_MAX_AGE_MS = 3_600_000;

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE_MS,
    secure: env.NODE_ENV === "production",
  };
}

export function placeholder(_req, res) {
  res.status(200).json({ status: "success", payload: [] });
}

export const register = asyncHandler(async (req, res) => {
  const payload = await registerUser(req.body);
  res.status(201).json({ status: "success", payload });
});

export const login = asyncHandler(async (req, res) => {
  const { token } = await loginUser(req.body);
  res.cookie(AUTH_COOKIE, token, cookieOptions());
  res.status(200).json({ status: "success", message: "Login correcto" });
});

export const current = [
  auth,
  (req, res) => {
    const { id, email, role } = req.user;
    res.status(200).json({ status: "success", payload: { id, email, role } });
  },
];

export function logout(_req, res) {
  const { maxAge: _maxAge, ...options } = cookieOptions();
  res.clearCookie(AUTH_COOKIE, options);
  res.status(200).json({ status: "success", message: "Sesión cerrada" });
}
