import { randomBytes } from "node:crypto";
import type Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../app.js";
import { createDatabase } from "../../db/connection.js";
import { runMigrations } from "../../db/migrate.js";
import { createInitialAdmin } from "../users/service.js";

const origin = "http://127.0.0.1:3001";
let db: Database.Database;
let app: ReturnType<typeof createApp>;
let admin: ReturnType<typeof request.agent>;
let adminPassword: string;

beforeEach(async () => {
  db = createDatabase(":memory:");
  runMigrations(db);
  adminPassword = randomBytes(32).toString("base64url");
  await createInitialAdmin(db, {
    email: "settings-admin@example.test",
    displayName: "Settings Admin",
    password: adminPassword,
  });
  app = createApp(db);
  admin = request.agent(app);
  await admin.post("/api/v1/auth/login")
    .set("Host", "127.0.0.1:3001")
    .set("Origin", origin)
    .send({
      email: "settings-admin@example.test",
      password: adminPassword,
    });
});

afterEach(() => db.close());

describe("settings lists", () => {
  it("returns starter lists and fixed payment methods", async () => {
    const response = await admin.get("/api/v1/settings");
    expect(response.status).toBe(200);
    expect(response.body.categories).toHaveLength(18);
    expect(response.body.deathReasons.map((reason: { name: string }) => reason.name)).toEqual([
      "Disease",
      "Heat or cold",
      "Predator",
      "Accident",
      "Unknown",
    ]);
    expect(response.body.paymentMethods.map((method: { value: string }) => method.value)).toEqual([
      "CASH",
      "BANK",
      "WALLET",
      "OTHER",
    ]);
  });

  it("adds, edits, and hides editable categories and death reasons", async () => {
    const createdCategory = await admin.post("/api/v1/settings/categories")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ kind: "EXPENSE", name: "Seasonal work" });
    expect(createdCategory.status).toBe(201);
    expect((await admin.post("/api/v1/settings/categories")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ kind: "EXPENSE", name: "Seasonal work" })).status).toBe(409);

    const lists = await admin.get("/api/v1/settings");
    const category = lists.body.categories.find((item: { name: string }) => item.name === "Seasonal work");
    expect(category).toBeDefined();
    const categoryUpdate = await admin.patch(`/api/v1/settings/categories/${category.id}`)
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ name: "Seasonal costs", isActive: false });
    expect(categoryUpdate.status).toBe(200);
    const systemCategory = lists.body.categories.find((item: { name: string }) => item.name === "Egg sales");
    expect((await admin.patch(`/api/v1/settings/categories/${systemCategory.id}`)
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ isActive: false })).status).toBe(409);

    const createdReason = await admin.post("/api/v1/settings/death-reasons")
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ name: "Other cause" });
    expect(createdReason.status).toBe(201);

    const afterCreate = await admin.get("/api/v1/settings");
    const reason = afterCreate.body.deathReasons.find((item: { name: string }) => item.name === "Other cause");
    const hiddenReason = await admin.patch(`/api/v1/settings/death-reasons/${reason.id}`)
      .set("Host", "127.0.0.1:3001")
      .set("Origin", origin)
      .send({ isActive: false });
    expect(hiddenReason.status).toBe(200);
  });
});
