import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import { hashPassword } from "../src/utils/hash.js";
import {
  clearDatabase,
  startTestDB,
  stopTestDB,
} from "../test-utils/mongo.js";

const PASSWORD = "Secreta123";

const validEvent = {
  title: "Congreso Tech 2026",
  description: "Backend y arquitectura",
  date: "2026-11-15T18:00:00.000Z",
  capacity: 100,
  location: "Auditorio",
};

let mongo;

before(async () => {
  mongo = await startTestDB();
  await Promise.all([User.init(), Event.init()]);
});

after(async () => {
  await stopTestDB(mongo);
});

beforeEach(async () => {
  await clearDatabase();
});

async function createSession(role, email) {
  const password = await hashPassword(PASSWORD);
  const user = await User.create({
    first_name: "Ana",
    last_name: "Pérez",
    email,
    password,
    role,
  });

  const agent = request.agent(app);
  const login = await agent
    .post("/api/sessions/login")
    .send({ email, password: PASSWORD });
  assert.equal(login.status, 200);

  return { user, agent };
}

describe("POST /api/events (autorización)", () => {
  it("responde 401 sin cookie", async () => {
    const res = await request(app).post("/api/events").send(validEvent);

    assert.equal(res.status, 401);
    assert.deepEqual(res.body, {
      status: "error",
      message: "No autenticado",
    });
  });

  it("responde 403 para rol user", async () => {
    const { agent } = await createSession("user", "user@mail.com");

    const res = await agent.post("/api/events").send(validEvent);

    assert.equal(res.status, 403);
    assert.deepEqual(res.body, {
      status: "error",
      message: "No tenés permisos para realizar esta acción",
    });
  });

  it("permite crear a un organizer y toma el organizer del JWT", async () => {
    const { user, agent } = await createSession(
      "organizer",
      "organizer@mail.com",
    );

    const res = await agent.post("/api/events").send({
      ...validEvent,
      organizer: "665f2a000000000000000099",
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.status, "success");
    assert.equal(res.body.payload.organizer, String(user._id));
    assert.equal(res.body.payload.title, validEvent.title);
    assert.ok(res.body.payload.id);
  });

  it("permite crear a un admin", async () => {
    const { agent } = await createSession("admin", "admin@mail.com");

    const res = await agent.post("/api/events").send(validEvent);

    assert.equal(res.status, 201);
    assert.equal(res.body.payload.status, "draft");
  });
});

describe("GET /api/users (solo admin)", () => {
  it("responde 401 sin cookie", async () => {
    const res = await request(app).get("/api/users");

    assert.equal(res.status, 401);
    assert.equal(res.body.message, "No autenticado");
  });

  it("responde 403 para organizer", async () => {
    const { agent } = await createSession(
      "organizer",
      "organizer@mail.com",
    );

    const res = await agent.get("/api/users");

    assert.equal(res.status, 403);
    assert.deepEqual(res.body, {
      status: "error",
      message: "No tenés permisos para realizar esta acción",
    });
  });

  it("permite listar usuarios al admin sin exponer password", async () => {
    const { agent } = await createSession("admin", "admin@mail.com");
    await createSession("user", "user@mail.com");

    const res = await agent.get("/api/users");

    assert.equal(res.status, 200);
    assert.equal(res.body.payload.length, 2);
    assert.deepEqual(Object.keys(res.body.payload[0]).sort(), [
      "email",
      "first_name",
      "id",
      "last_name",
      "role",
    ]);
    assert.equal(JSON.stringify(res.body).includes("password"), false);
    assert.equal(JSON.stringify(res.body).includes("$2"), false);
  });
});

describe("Propiedad de eventos", () => {
  it("organizer puede modificar su propio evento", async () => {
    const { agent } = await createSession(
      "organizer",
      "owner@mail.com",
    );
    const created = await agent.post("/api/events").send(validEvent);

    const res = await agent
      .patch(`/api/events/${created.body.payload.id}`)
      .send({ title: "Título actualizado" });

    assert.equal(res.status, 200);
    assert.equal(res.body.payload.title, "Título actualizado");
  });

  it("organizer no puede modificar un evento ajeno (403)", async () => {
    const { agent: owner } = await createSession(
      "organizer",
      "owner@mail.com",
    );
    const { agent: other } = await createSession(
      "organizer",
      "other@mail.com",
    );
    const created = await owner.post("/api/events").send(validEvent);

    const res = await other
      .patch(`/api/events/${created.body.payload.id}`)
      .send({ title: "No autorizado" });

    assert.equal(res.status, 403);
    assert.deepEqual(res.body, {
      status: "error",
      message: "No tenés permisos para realizar esta acción",
    });
  });

  it("admin puede modificar cualquier evento", async () => {
    const { agent: owner } = await createSession(
      "organizer",
      "owner@mail.com",
    );
    const { agent: admin } = await createSession("admin", "admin@mail.com");
    const created = await owner.post("/api/events").send(validEvent);

    const res = await admin
      .patch(`/api/events/${created.body.payload.id}`)
      .send({ status: "cancelled" });

    assert.equal(res.status, 200);
    assert.equal(res.body.payload.status, "cancelled");
  });

  it("organizer no puede eliminar un evento ajeno (403)", async () => {
    const { agent: owner } = await createSession(
      "organizer",
      "owner@mail.com",
    );
    const { agent: other } = await createSession(
      "organizer",
      "other@mail.com",
    );
    const created = await owner.post("/api/events").send(validEvent);

    const res = await other.delete(`/api/events/${created.body.payload.id}`);

    assert.equal(res.status, 403);
  });

  it("admin puede eliminar cualquier evento", async () => {
    const { agent: owner } = await createSession(
      "organizer",
      "owner@mail.com",
    );
    const { agent: admin } = await createSession("admin", "admin@mail.com");
    const created = await owner.post("/api/events").send(validEvent);

    const res = await admin.delete(`/api/events/${created.body.payload.id}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.payload.id, created.body.payload.id);
  });

  it("responde 404 al modificar un evento inexistente", async () => {
    const { agent } = await createSession(
      "organizer",
      "organizer@mail.com",
    );

    const res = await agent
      .patch("/api/events/665f2a000000000000000001")
      .send({ title: "Inexistente" });

    assert.equal(res.status, 404);
    assert.equal(res.body.message, "Evento no encontrado");
  });

  it("responde 400 con datos de evento inválidos", async () => {
    const { agent } = await createSession(
      "organizer",
      "organizer@mail.com",
    );

    const res = await agent.post("/api/events").send({
      title: "AB",
      date: "no-es-fecha",
      capacity: 0,
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.message, "Datos inválidos");
  });

  it("responde 400 con un id de evento inválido", async () => {
    const { agent } = await createSession(
      "organizer",
      "organizer@mail.com",
    );

    const res = await agent
      .patch("/api/events/no-es-un-id")
      .send({ title: "Válido" });

    assert.equal(res.status, 400);
    assert.equal(res.body.message, "Datos inválidos");
  });
});
