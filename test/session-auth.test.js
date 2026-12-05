import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import User from "../src/models/User.js";
import { env } from "../src/config/env.js";
import { verifyToken } from "../src/utils/jwt.js";
import {
  clearDatabase,
  startTestDB,
  stopTestDB,
} from "../test-utils/mongo.js";

const validUser = {
  first_name: "Ana",
  last_name: "Pérez",
  email: "ana@mail.com",
  password: "Secreta123",
};

let mongo;

before(async () => {
  mongo = await startTestDB();
  await User.init();
});

after(async () => {
  await stopTestDB(mongo);
});

beforeEach(async () => {
  await clearDatabase();
});

async function registerUser(overrides = {}) {
  return request(app)
    .post("/api/sessions/register")
    .send({ ...validUser, ...overrides });
}

function getToken(res) {
  const cookies = res.headers["set-cookie"] ?? [];
  const cookie = cookies.find((value) => value.startsWith("currentUser="));
  return cookie?.split(";")[0].slice("currentUser=".length);
}

describe("POST /api/sessions/login", () => {
  it("autentica credenciales válidas y setea la cookie currentUser", async () => {
    await registerUser();

    const res = await request(app)
      .post("/api/sessions/login")
      .send({ email: "ana@mail.com", password: "Secreta123" });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      status: "success",
      message: "Login correcto",
    });

    const setCookie = res.headers["set-cookie"].join(";");
    assert.match(setCookie, /currentUser=/);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);
    assert.match(setCookie, /Max-Age=3600/);
    assert.doesNotMatch(setCookie, /Secure/i);
  });

  it("genera un JWT con solo id, email y role", async () => {
    await registerUser();

    const res = await request(app)
      .post("/api/sessions/login")
      .send({ email: "ana@mail.com", password: "Secreta123" });

    const decoded = verifyToken(getToken(res));
    assert.deepEqual(Object.keys(decoded).sort(), [
      "email",
      "exp",
      "iat",
      "id",
      "role",
    ]);
    assert.equal(decoded.email, "ana@mail.com");
    assert.equal(decoded.role, "user");
    assert.equal(JSON.stringify(decoded).includes("Secreta123"), false);
  });

  it("normaliza el email al iniciar sesión", async () => {
    await registerUser();

    const res = await request(app)
      .post("/api/sessions/login")
      .send({ email: "  ANA@Mail.com ", password: "Secreta123" });

    assert.equal(res.status, 200);
  });

  it("responde 400 si falta el email o la contraseña", async () => {
    const res = await request(app)
      .post("/api/sessions/login")
      .send({ email: "ana@mail.com" });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, {
      status: "error",
      message: "Email y contraseña son obligatorios",
    });
  });

  it("responde 401 genérico si el email no existe", async () => {
    const res = await request(app)
      .post("/api/sessions/login")
      .send({ email: "nadie@mail.com", password: "Secreta123" });

    assert.equal(res.status, 401);
    assert.deepEqual(res.body, {
      status: "error",
      message: "Credenciales inválidas",
    });
    assert.equal(res.headers["set-cookie"], undefined);
  });

  it("responde 401 genérico si la contraseña es incorrecta", async () => {
    await registerUser();

    const res = await request(app)
      .post("/api/sessions/login")
      .send({ email: "ana@mail.com", password: "Incorrecta123" });

    assert.equal(res.status, 401);
    assert.deepEqual(res.body, {
      status: "error",
      message: "Credenciales inválidas",
    });
    assert.equal(res.headers["set-cookie"], undefined);
  });
});

describe("GET /api/sessions/current", () => {
  it("devuelve id, email y role con la cookie de sesión", async () => {
    const agent = request.agent(app);
    await registerUser();
    await agent
      .post("/api/sessions/login")
      .send({ email: "ana@mail.com", password: "Secreta123" });

    const res = await agent.get("/api/sessions/current");

    assert.equal(res.status, 200);
    assert.deepEqual(Object.keys(res.body.payload).sort(), [
      "email",
      "id",
      "role",
    ]);
    assert.equal(res.body.payload.email, "ana@mail.com");
    assert.equal(res.body.payload.role, "user");
    assert.ok(res.body.payload.id);
    assert.equal("password" in res.body.payload, false);
  });

  it("responde 401 sin cookie", async () => {
    const res = await request(app).get("/api/sessions/current");

    assert.equal(res.status, 401);
    assert.deepEqual(res.body, {
      status: "error",
      message: "No autenticado",
    });
  });

  it("responde 401 con un token manipulado", async () => {
    await registerUser();
    const login = await request(app)
      .post("/api/sessions/login")
      .send({ email: "ana@mail.com", password: "Secreta123" });
    const tampered = `${getToken(login)}x`;

    const res = await request(app)
      .get("/api/sessions/current")
      .set("Cookie", `currentUser=${tampered}`);

    assert.equal(res.status, 401);
    assert.deepEqual(res.body, {
      status: "error",
      message: "No autenticado",
    });
  });

  it("responde 401 con un token expirado", async () => {
    const expired = jwt.sign(
      { id: "1", email: "ana@mail.com", role: "user" },
      env.JWT_SECRET,
      { expiresIn: "-1s" },
    );

    const res = await request(app)
      .get("/api/sessions/current")
      .set("Cookie", `currentUser=${expired}`);

    assert.equal(res.status, 401);
    assert.deepEqual(res.body, {
      status: "error",
      message: "No autenticado",
    });
  });
});

describe("POST /api/sessions/logout", () => {
  it("elimina la cookie y luego /current responde 401", async () => {
    const agent = request.agent(app);
    await registerUser();
    await agent
      .post("/api/sessions/login")
      .send({ email: "ana@mail.com", password: "Secreta123" });

    const res = await agent.post("/api/sessions/logout");

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      status: "success",
      message: "Sesión cerrada",
    });

    const current = await agent.get("/api/sessions/current");
    assert.equal(current.status, 401);
  });
});
