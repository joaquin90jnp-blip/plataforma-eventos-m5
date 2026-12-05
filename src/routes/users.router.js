import { Router } from "express";
import { listUsers } from "../controllers/users.controller.js";
import { auth } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/authorize.middleware.js";
import { methodNotAllowed } from "../middlewares/methodNotAllowed.js";

const router = Router();

router.get("/", auth, authorize("admin"), listUsers);
router.all("/", methodNotAllowed(["GET", "HEAD"]));

export default router;
