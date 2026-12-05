import * as usersDao from "../dao/users.dao.js";

export async function findByEmail(email) {
  return usersDao.findByEmail(email);
}

export async function findByEmailWithPassword(email) {
  return usersDao.findByEmailWithPassword(email);
}

export async function createUser(userData) {
  return usersDao.create(userData);
}

export async function findAll() {
  return usersDao.findAll();
}
