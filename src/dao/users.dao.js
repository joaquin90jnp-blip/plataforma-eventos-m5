import User from "../models/User.js";

export async function findByEmail(email) {
  return User.findOne({ email }).lean();
}

/**
 * Busca por email incluyendo el hash de la contraseña.
 * Solo lo usa el login para comparar credenciales.
 */
export async function findByEmailWithPassword(email) {
  return User.findOne({ email }).select("+password").lean();
}

export async function create(userData) {
  const user = await User.create(userData);
  return user.toObject();
}

export async function findAll() {
  return User.find().sort({ email: 1 }).lean();
}
