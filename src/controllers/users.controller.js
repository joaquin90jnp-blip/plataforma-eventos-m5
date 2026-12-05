import { getUsers } from "../services/users.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listUsers = asyncHandler(async (_req, res) => {
  const payload = await getUsers();
  res.status(200).json({ status: "success", payload });
});
