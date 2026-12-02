import { afterAll, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";

const app = await buildApp();

afterAll(async () => {
  await app.close();
});

describe("DevFlow API", () => {
  it("serves a health check", async () => {
    const response = await app.inject({ method: "GET", url: "/v1/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      data: { status: "ok", service: "devflow-api", version: "0.1.0" },
    });
  });

  it("rejects unauthenticated access to protected routes", async () => {
    const response = await app.inject({ method: "GET", url: "/v1/dashboard" });
    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("UNAUTHORIZED");
  });

  it("returns a structured 404 envelope", async () => {
    const response = await app.inject({ method: "GET", url: "/v1/nope" });
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe("NOT_FOUND");
  });
});
