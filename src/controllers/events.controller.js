import {
  createEvent as createEventService,
  deleteEvent as deleteEventService,
  getEvents,
  updateEvent as updateEventService,
} from "../services/events.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listEvents = asyncHandler(async (req, res) => {
  const payload = await getEvents(req.query);
  res.status(200).json({ status: "success", payload });
});

export const createEvent = asyncHandler(async (req, res) => {
  const payload = await createEventService(req.body, req.user);
  res.status(201).json({ status: "success", payload });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const payload = await updateEventService(
    req.params.id,
    req.body,
    req.user,
  );
  res.status(200).json({ status: "success", payload });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const payload = await deleteEventService(req.params.id, req.user);
  res.status(200).json({ status: "success", payload });
});
