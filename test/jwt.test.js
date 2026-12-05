import { describe, it } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { signToken, verifyToken } from "../src/utils/jwt.js";
import { env } from "../src/config/env.js";

const payload = { id: "665f2a000000000000000001", email: "ana@mail.com", role: "user" };

describe("utils/jwt", () => {
  it("firma y verifica un token con id, email y role", () => {
    const token = signToken(payload);
    const decoded = verifyToken(token);

    assert.equal(decoded.id, payload.id);
    assert.equal(decoded.email, payload.email);
    assert.equal(decoded.role, payload.role);
    assert.ok(decoded.exp > decoded.iat);
  });

  it("no incluye campos extra como password", () => {
    const token = signToken({ ...payload, password: "Secreta123" });

    assert.equal(JSON.stringify(verifyToken(token)).includes("password"), false);
  });

  it("rechaza un token manipulado", () => {
    const token = signToken(payload);
    assert.throws(() => verifyToken(`${token}x`));
  });

  it("rechaza un token expirado", () => {
    const expired = jwt.sign(payload, env.JWT_SECRET, { expiresIn: "-1s" });
    assert.throws(() => verifyToken(expired));
  });

  it("rechaza un token firmado con otra clave", () => {
    const token = jwt.sign(payload, "otra-clave", { expiresIn: "1h" });
    assert.throws(() => verifyToken(token));
  });
});
