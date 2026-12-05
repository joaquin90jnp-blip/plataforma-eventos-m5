import passport from "passport";
import { AUTH_COOKIE } from "../config/passport.config.js";

export { AUTH_COOKIE };

/**
 * Middleware de la estrategia 'current' para proteger rutas.
 * Toda la validación del JWT vive en config/passport.config.js.
 */
export const auth = passport.authenticate("current", { session: false });
