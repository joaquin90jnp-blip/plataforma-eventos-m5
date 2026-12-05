/**
 * Autorización por roles. Uso: authorize("organizer", "admin").
 * Debe ejecutarse después del middleware de autenticación.
 */
export function authorize(...allowedRoles) {
  return function (req, res, next) {
    if (!req.user) {
      return res
        .status(401)
        .json({ status: "error", message: "No autenticado" });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: "error",
        message: "No tenés permisos para realizar esta acción",
      });
    }

    return next();
  };
}
