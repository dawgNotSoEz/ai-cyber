import { IncidentCategory, IncidentSeverity } from "@prisma/client";
import { analyzeText } from "../src/services/ai.service";

describe("AI rule engine", () => {
  it("classifies encrypted files as critical ransomware", () => {
    const result = analyzeText("Outage", "Several encrypted files and a ransom note appeared on a workstation.");
    expect(result.classification).toBe(IncidentCategory.RANSOMWARE);
    expect(result.predictedSeverity).toBe(IncidentSeverity.CRITICAL);
    expect(result.recommendedActions).toContain("Isolate affected endpoints");
  });

  it("detects fake login phishing", () => {
    const result = analyzeText("Suspicious email", "A fake login portal is asking users for credentials.");
    expect(result.classification).toBe(IncidentCategory.PHISHING);
    expect(result.credentialReset).toBe(true);
  });
});
