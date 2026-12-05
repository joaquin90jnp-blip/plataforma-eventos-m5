import * as usersRepository from "../repositories/users.repository.js";
import { toPublicUser } from "../models/User.js";

export async function getUsers() {
  const users = await usersRepository.findAll();
  return users.map(toPublicUser);
}
