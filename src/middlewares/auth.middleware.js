import { verifyToken } from "../utils/jwt.js";

export const AUTH_COOKIE = "currentUser";

/**
 * Lee la cookie currentUser, verifica el JWT y guarda el payload en req.user.
 * Responde 401 si no hay cookie o el token es inválido o expiró.
 */
export function auth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE];

  if (!token) {
    return res
      .status(401)
      .json({ status: "error", message: "No autenticado" });
  }

  try {
    req.user = verifyToken(token);
    return next();
  } catch {
    return res
      .status(401)
      .json({ status: "error", message: "No autenticado" });
  }
}
