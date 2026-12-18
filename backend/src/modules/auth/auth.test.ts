import { afterEach, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createHash, randomBytes } from "node:crypto";
import { createApp } from "../../app.js";
import { createDatabase } from "../../db/connection.js";
import { runMigrations } from "../../db/migrate.js";
import type Database from "better-sqlite3";
import { createInitialAdmin } from "../users/service.js";

const origin = "http://127.0.0.1:3001";
const testPassword = randomBytes(32).toString("base64url");
let db: Database.Database;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  db = createDatabase(":memory:");
  runMigrations(db);
  await createInitialAdmin(db, {
    email: "owner@example.test",
    displayName: "Farm Admin",
    password: testPassword,
  });
  app = createApp(db);
});

afterEach(() => db.close());

describe("local authentication", () => {
  it("reports API health and applies the initial schema", async () => {
    const response = await request(app).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(db.prepare("SELECT COUNT(*) AS count FROM categories").get()).toEqual({ count: 18 });
    runMigrations(db);
    expect(db.prepare("SELECT COUNT(*) AS count FROM categories").get()).toEqual({ count: 18 });
    expect(db.prepare("SELECT COUNT(*) AS count FROM schema_migrations").get()).toEqual({ count: 1 });
  });

  it("rejects a wrong Origin on state-changing requests", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", "https://untrusted.example")
      .send({ email: "owner@example.test", password: testPassword });
    expect(response.status).toBe(403);
  });

  it("creates a hashed session cookie and supports me and logout", async () => {
    const agent = request.agent(app);
    const response = await agent
      .post("/api/v1/auth/login")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ email: "OWNER@example.test", password: testPassword });

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      email: "owner@example.test",
      displayName: "Farm Admin",
      role: "ADMIN",
    });
    const cookie = (response.headers["set-cookie"] as string[])[0]!;
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    const token = cookie.match(/farm_session=([^;]+)/)![1]!;
    const stored = db.prepare("SELECT token_hash FROM sessions").get() as { token_hash: string };
    expect(stored.token_hash).toBe(createHash("sha256").update(token).digest("hex"));

    const currentUser = await agent.get("/api/v1/auth/me");
    expect(currentUser.status).toBe(200);
    expect(currentUser.body.user.email).toBe("owner@example.test");

    const logout = await agent
      .post("/api/v1/auth/logout")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin);
    expect(logout.status).toBe(204);
    expect((await agent.get("/api/v1/auth/me")).status).toBe(401);
  });
});
