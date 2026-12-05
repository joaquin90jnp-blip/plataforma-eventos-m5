/**
 * Detecta el error E11000 de MongoDB (índice único de email).
 * La validación de autenticación vive en config/passport.config.js.
 */
export function isDuplicateEmailError(error) {
  return error?.code === 11000;
}
