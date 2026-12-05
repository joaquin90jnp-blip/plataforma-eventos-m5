import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

/**
 * Firma un JWT con la información mínima del usuario.
 * Nunca incluye la contraseña ni datos sensibles.
 * @param {{ id: string, email: string, role: string }} payload
 * @returns {string} token firmado
 */
export function signToken({ id, email, role }) {
  if (!env.JWT_SECRET) {
    throw new Error("JWT_SECRET no está configurada");
  }
  return jwt.sign({ id, email, role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

/**
 * Verifica un JWT. Lanza si el token es inválido o expiró.
 * @param {string} token
 * @returns {jwt.JwtPayload}
 */
export function verifyToken(token) {
  if (!env.JWT_SECRET) {
    throw new Error("JWT_SECRET no está configurada");
  }
  return jwt.verify(token, env.JWT_SECRET);
}
