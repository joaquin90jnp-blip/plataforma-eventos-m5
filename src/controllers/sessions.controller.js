import { env } from "../config/env.js";
import { AUTH_COOKIE } from "../config/passport.config.js";
import { signToken } from "../utils/jwt.js";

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

/**
 * req.user lo completa la estrategia 'register' de Passport.
 */
export function register(req, res) {
  res.status(201).json({ status: "success", payload: req.user });
}

/**
 * req.user lo completa la estrategia 'login'. El controller, no la
 * estrategia, firma el JWT y setea la cookie HttpOnly.
 */
export function login(req, res) {
  const { id, email, role } = req.user;
  const token = signToken({ id, email, role });
  res.cookie(AUTH_COOKIE, token, cookieOptions());
  res.status(200).json({ status: "success", message: "Login correcto" });
}

/**
 * req.user lo completa la estrategia 'current' a partir del JWT.
 */
export function current(req, res) {
  const { id, email, role } = req.user;
  res.status(200).json({ status: "success", payload: { id, email, role } });
}

export function logout(_req, res) {
  const { maxAge: _maxAge, ...options } = cookieOptions();
  res.clearCookie(AUTH_COOKIE, options);
  res.status(200).json({ status: "success", message: "Sesión cerrada" });
}
