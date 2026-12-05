import * as eventsRepository from "../repositories/events.repository.js";
import { toPublicEvent } from "../models/Event.js";
import { httpError } from "../utils/httpError.js";

export const DEFAULT_EVENTS_LIMIT = 20;
export const MAX_EVENTS_LIMIT = 100;
const PAGINATION_ERROR = "Parámetros de paginación inválidos";

function parseInteger(value, { min, max }) {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw httpError(400, PAGINATION_ERROR);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw httpError(400, PAGINATION_ERROR);
  }
  return parsed;
}

/**
 * Normaliza `limit` y `offset` desde el query string.
 * Valores ausentes usan 20 y 0; los inválidos producen 400.
 */
export function parsePagination({ limit, offset } = {}) {
  return {
    limit:
      limit === undefined || limit === ""
        ? DEFAULT_EVENTS_LIMIT
        : parseInteger(limit, { min: 1, max: MAX_EVENTS_LIMIT }),
    offset:
      offset === undefined || offset === ""
        ? 0
        : parseInteger(offset, { min: 0, max: Number.MAX_SAFE_INTEGER }),
  };
}

export async function getEvents(query = {}) {
  const pagination = parsePagination(query);
  const events = await eventsRepository.findAll(pagination);
  return events.map(toPublicEvent);
}

const EVENT_FIELDS = [
  "title",
  "description",
  "date",
  "capacity",
  "location",
  "status",
];

function pickEventFields(input) {
  const data = {};
  for (const field of EVENT_FIELDS) {
    if (input?.[field] !== undefined) data[field] = input[field];
  }
  return data;
}

function isOwner(event, actor) {
  return (
    event.organizer !== null &&
    event.organizer !== undefined &&
    String(event.organizer) === String(actor.id)
  );
}

export function assertCanManageEvent(event, actor) {
  if (actor?.role === "admin") return;
  if (!isOwner(event, actor)) {
    throw httpError(403, "No tenés permisos para realizar esta acción");
  }
}

async function findEventOr404(id) {
  const event = await eventsRepository.findById(id);
  if (!event) {
    throw httpError(404, "Evento no encontrado");
  }
  return event;
}

/**
 * Crea un evento a nombre del usuario autenticado. El organizer del body
 * se ignora: siempre se toma del JWT.
 */
export async function createEvent(input, actor) {
  const data = pickEventFields(input);
  data.organizer = actor.id;
  const event = await eventsRepository.createEvent(data);
  return toPublicEvent(event);
}

/**
 * Modifica un evento. Organizer solo si es propio; admin cualquiera.
 */
export async function updateEvent(id, input, actor) {
  const event = await findEventOr404(id);
  assertCanManageEvent(event, actor);
  const updated = await eventsRepository.updateEvent(
    id,
    pickEventFields(input),
  );
  return toPublicEvent(updated);
}

/**
 * Elimina un evento con la misma regla de propiedad que la modificación.
 */
export async function deleteEvent(id, actor) {
  const event = await findEventOr404(id);
  assertCanManageEvent(event, actor);
  await eventsRepository.deleteEvent(id);
  return toPublicEvent(event);
}

