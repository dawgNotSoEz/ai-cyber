import { describe, expect, it } from "vitest";
import { titleCase } from "./utils";

describe("titleCase", () => {
  it("formats enum labels for the SOC UI", () => {
    expect(titleCase("DATA_BREACH")).toBe("Data Breach");
  });
});
