import passport from "passport";
import * as usersRepository from "../repositories/users.repository.js";
import {
  hashPassword,
  isPasswordTooLong,
  verifyPassword,
} from "../utils/hash.js";
import { verifyToken } from "../utils/jwt.js";
import { toPublicUser } from "../models/User.js";
import { httpError } from "../utils/httpError.js";
import { isDuplicateEmailError } from "../services/sessions.service.js";
import {
  isEmptyValue,
  isValidEmail,
  normalizeEmail,
  MIN_PASSWORD_LENGTH,
} from "../utils/validation.js";

export const AUTH_COOKIE = "currentUser";

/**
 * Estrategia de registro: concentra validación, normalización, bcrypt,
 * control de duplicados y rol por defecto. El rol nunca se toma del body.
 */
class RegisterStrategy extends passport.Strategy {
  constructor() {
    super();
    this.name = "register";
  }

  async authenticate(req) {
    try {
      const { first_name, last_name, email, password } = req.body ?? {};

      if (
        isEmptyValue(first_name) ||
        isEmptyValue(last_name) ||
        isEmptyValue(email) ||
        isEmptyValue(password)
      ) {
        throw httpError(400, "Faltan campos obligatorios");
      }

      const normalizedEmail = normalizeEmail(email);
      if (!isValidEmail(normalizedEmail)) {
        throw httpError(400, "Email inválido");
      }

      if (String(password).length < MIN_PASSWORD_LENGTH) {
        throw httpError(
          400,
          `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`,
        );
      }

      if (isPasswordTooLong(password)) {
        throw httpError(400, "La contraseña no puede superar los 72 bytes");
      }

      const existing = await usersRepository.findByEmail(normalizedEmail);
      if (existing) {
        throw httpError(409, "El email ya está registrado");
      }

      const passwordHash = await hashPassword(String(password));

      let user;
      try {
        user = await usersRepository.createUser({
          first_name: String(first_name).trim(),
          last_name: String(last_name).trim(),
          email: normalizedEmail,
          password: passwordHash,
          role: "user",
        });
      } catch (error) {
        // Condición de carrera: el índice único de email rechazó el insert.
        if (isDuplicateEmailError(error)) {
          throw httpError(409, "El email ya está registrado");
        }
        throw error;
      }

      this.success(toPublicUser(user));
    } catch (error) {
      this.error(error);
    }
  }
}

/**
 * Estrategia de login: valida credenciales contra el hash bcrypt.
 * No genera el JWT; eso lo hace el controller tras autenticar.
 */
class LoginStrategy extends passport.Strategy {
  constructor() {
    super();
    this.name = "login";
  }

  async authenticate(req) {
    try {
      const { email, password } = req.body ?? {};

      if (isEmptyValue(email) || isEmptyValue(password)) {
        throw httpError(400, "Email y contraseña son obligatorios");
      }

      const normalizedEmail = normalizeEmail(email);
      const user =
        await usersRepository.findByEmailWithPassword(normalizedEmail);

      const passwordMatches =
        user && (await verifyPassword(String(password), user.password));

      if (!passwordMatches) {
        throw httpError(401, "Credenciales inválidas");
      }

      this.success(toPublicUser(user));
    } catch (error) {
      this.error(error);
    }
  }
}

/**
 * Estrategia current: lee la cookie, verifica el JWT y expone el payload
 * público en req.user. No consulta la base de datos.
 */
class CurrentStrategy extends passport.Strategy {
  constructor() {
    super();
    this.name = "current";
  }

  authenticate(req) {
    const token = req.cookies?.[AUTH_COOKIE];

    if (!token) {
      this.error(httpError(401, "No autenticado"));
      return;
    }

    try {
      const { id, email, role } = verifyToken(token);
      this.success({ id, email, role });
    } catch {
      this.error(httpError(401, "No autenticado"));
    }
  }
}

let configured = false;

/**
 * Registra todas las estrategias una sola vez.
 * Para sumar Google/GitHub alcanza con agregar otra estrategia en este archivo.
 */
export function configurePassport() {
  if (configured) return passport;
  passport.use(new RegisterStrategy());
  passport.use(new LoginStrategy());
  passport.use(new CurrentStrategy());
  configured = true;
  return passport;
}
