import { describe, it } from "node:test";
import assert from "node:assert/strict";
import passport from "passport";
import { configurePassport } from "../src/config/passport.config.js";
import { auth } from "../src/middlewares/auth.middleware.js";

describe("config/passport", () => {
  it("registra las estrategias register, login y current", () => {
    configurePassport();

    for (const name of ["register", "login", "current"]) {
      const strategy = passport._strategy(name);
      assert.ok(strategy, `falta la estrategia ${name}`);
      assert.equal(strategy.name, name);
    }
  });

  it("configurePassport es idempotente y devuelve passport", () => {
    assert.equal(configurePassport(), passport);
    assert.equal(configurePassport(), passport);
  });

  it("expone el middleware auth de la estrategia current", () => {
    assert.equal(typeof auth, "function");
  });
});
