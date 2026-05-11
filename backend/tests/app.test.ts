import request from "supertest";
import { createApp } from "../src/app";

describe("app", () => {
  it("returns health status", async () => {
    const res = await request(createApp()).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});
