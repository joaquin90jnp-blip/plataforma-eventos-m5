import { Router } from "express";
import {
  createEvent,
  deleteEvent,
  listEvents,
  updateEvent,
} from "../controllers/events.controller.js";
import { auth } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/authorize.middleware.js";
import { methodNotAllowed } from "../middlewares/methodNotAllowed.js";

const router = Router();

router.get("/", listEvents);
router.post("/", auth, authorize("organizer", "admin"), createEvent);
router.all("/", methodNotAllowed(["GET", "HEAD", "POST"]));

router.patch(
  "/:id",
  auth,
  authorize("organizer", "admin"),
  updateEvent,
);
router.delete(
  "/:id",
  auth,
  authorize("organizer", "admin"),
  deleteEvent,
);
router.all("/:id", methodNotAllowed(["PATCH", "DELETE"]));

export default router;
