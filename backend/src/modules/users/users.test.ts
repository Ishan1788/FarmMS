import { randomBytes } from "node:crypto";
import type Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../app.js";
import { createDatabase } from "../../db/connection.js";
import { runMigrations } from "../../db/migrate.js";
import { createInitialAdmin } from "./service.js";

const origin = "http://127.0.0.1:3001";
let db: Database.Database;
let app: ReturnType<typeof createApp>;
let adminPassword: string;

function password(): string {
  return randomBytes(32).toString("base64url");
}

function login(email: string, passwordValue: string) {
  return request.agent(app).post("/api/v1/auth/login")
    .set("Host", "127.0.0.1:3001")
    .set("Origin", origin)
    .send({ email, password: passwordValue });
}

beforeEach(async () => {
  db = createDatabase(":memory:");
  runMigrations(db);
  adminPassword = password();
  await createInitialAdmin(db, {
    email: "admin@example.test",
    displayName: "Farm Admin",
    password: adminPassword,
  });
  app = createApp(db);
});

afterEach(() => db.close());

describe("user management and roles", () => {
  it("allows Admin user management and denies it to Viewers", async () => {
    const admin = request.agent(app);
    const loginResponse = await admin.post("/api/v1/auth/login")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ email: "admin@example.test", password: adminPassword });
    expect(loginResponse.status).toBe(200);

    const viewerPassword = password();
    const created = await admin.post("/api/v1/users")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({
        email: "viewer@example.test",
        displayName: "Farm Viewer",
        password: viewerPassword,
        role: "VIEWER",
      });
    expect(created.status).toBe(201);

    const users = await admin.get("/api/v1/users");
    expect(users.status).toBe(200);
    expect(users.body.users).toHaveLength(2);
    expect(JSON.stringify(users.body)).not.toContain("password_hash");

    const viewer = request.agent(app);
    const viewerLogin = await viewer.post("/api/v1/auth/login")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ email: "viewer@example.test", password: viewerPassword });
    expect(viewerLogin.status).toBe(200);
    expect((await viewer.get("/api/v1/users")).status).toBe(403);
    expect((await viewer.get("/api/v1/settings")).status).toBe(200);
    expect((await viewer.post("/api/v1/settings/categories")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ kind: "EXPENSE", name: "Viewer category" })).status).toBe(403);
  });

  it("blocks demotion or deactivation of the last active Admin", async () => {
    const admin = request.agent(app);
    await admin.post("/api/v1/auth/login")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ email: "admin@example.test", password: adminPassword });
    const users = await admin.get("/api/v1/users");
    const adminId = users.body.users[0].id as string;

    const deactivated = await admin.patch(`/api/v1/users/${adminId}`)
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ isActive: false });
    expect(deactivated.status).toBe(409);

    const demoted = await admin.patch(`/api/v1/users/${adminId}`)
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ role: "EDITOR" });
    expect(demoted.status).toBe(409);
  });

  it("persists calendar preference and changes the signed-in user's password", async () => {
    const admin = request.agent(app);
    await admin.post("/api/v1/auth/login")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ email: "admin@example.test", password: adminPassword });

    const preference = await admin.patch("/api/v1/users/me/calendar-preference")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ calendarPref: "AD" });
    expect(preference.body.calendarPref).toBe("AD");
    expect((await admin.get("/api/v1/auth/me")).body.user.calendarPref).toBe("AD");

    const nextPassword = password();
    const changed = await admin.post("/api/v1/auth/change-password")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ currentPassword: adminPassword, newPassword: nextPassword });
    expect(changed.status).toBe(200);
    expect((await admin.get("/api/v1/auth/me")).status).toBe(200);
    expect((await login("admin@example.test", adminPassword)).status).toBe(401);
    expect((await login("admin@example.test", nextPassword)).status).toBe(200);
  });

  it("preserves the current session when Admin resets their own password", async () => {
    const admin = request.agent(app);
    await admin.post("/api/v1/auth/login")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ email: "admin@example.test", password: adminPassword });
    const otherSession = request.agent(app);
    await otherSession.post("/api/v1/auth/login")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ email: "admin@example.test", password: adminPassword });
    const users = await admin.get("/api/v1/users");
    const adminId = users.body.users[0].id as string;
    const nextPassword = password();

    const response = await admin.patch(`/api/v1/users/${adminId}`)
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ password: nextPassword });
    expect(response.status).toBe(200);
    expect((await admin.get("/api/v1/auth/me")).status).toBe(200);
    expect((await otherSession.get("/api/v1/auth/me")).status).toBe(401);
    expect((await login("admin@example.test", nextPassword)).status).toBe(200);
  });

  it("revokes a user's sessions when deactivated", async () => {
    const admin = request.agent(app);
    await admin.post("/api/v1/auth/login")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ email: "admin@example.test", password: adminPassword });
    const editorPassword = password();
    await admin.post("/api/v1/users")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({
        email: "editor@example.test",
        displayName: "Farm Editor",
        password: editorPassword,
        role: "EDITOR",
      });
    const editor = request.agent(app);
    await editor.post("/api/v1/auth/login")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ email: "editor@example.test", password: editorPassword });
    const users = await admin.get("/api/v1/users");
    const editorId = users.body.users.find((item: { email: string }) => item.email === "editor@example.test").id as string;

    const deactivated = await admin.patch(`/api/v1/users/${editorId}`)
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ isActive: false });
    expect(deactivated.status).toBe(200);
    expect((await editor.get("/api/v1/auth/me")).status).toBe(401);

    const reactivated = await admin.patch(`/api/v1/users/${editorId}`)
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ isActive: true });
    expect(reactivated.status).toBe(200);
    expect((await editor.get("/api/v1/auth/me")).status).toBe(401);
  });
});
