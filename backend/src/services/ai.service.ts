import { IncidentCategory, IncidentSeverity } from "@prisma/client";

type AiResult = {
  predictedSeverity: IncidentSeverity;
  confidence: number;
  classification: IncidentCategory;
  reasoning: string;
  keyIndicators: string[];
  threatsDetected: string[];
  recommendedActions: string[];
  isolationRequired: boolean;
  credentialReset: boolean;
  ipBlocksRecommended: string[];
  riskScore: number;
};

const rules = [
  {
    terms: ["encrypted files", "ransom note", "decrypt", "bitcoin"],
    category: IncidentCategory.RANSOMWARE,
    severity: IncidentSeverity.CRITICAL,
    actions: ["Isolate affected endpoints", "Disable lateral movement paths", "Preserve disk images", "Notify incident commander"]
  },
  {
    terms: ["database dumped", "data exfiltration", "leaked records", "dumped"],
    category: IncidentCategory.DATA_BREACH,
    severity: IncidentSeverity.CRITICAL,
    actions: ["Preserve database logs", "Rotate exposed credentials", "Notify legal and compliance", "Block exfiltration destination"]
  },
  {
    terms: ["fake login", "credential", "spoofed", "paypal", "phishing"],
    category: IncidentCategory.PHISHING,
    severity: IncidentSeverity.HIGH,
    actions: ["Block sender domain", "Reset credentials for impacted users", "Preserve email headers", "Run mailbox sweep"]
  },
  {
    terms: ["sql injection", "union select", "or 1=1", "web shell"],
    category: IncidentCategory.SQL_INJECTION,
    severity: IncidentSeverity.HIGH,
    actions: ["Patch vulnerable endpoint", "Review WAF logs", "Rotate database credentials", "Run integrity checks"]
  },
  {
    terms: ["ddos", "traffic spike", "botnet", "packet flood"],
    category: IncidentCategory.DDOS,
    severity: IncidentSeverity.HIGH,
    actions: ["Enable DDoS mitigation", "Block abusive IP ranges", "Coordinate with ISP", "Scale edge capacity"]
  },
  {
    terms: ["malware", "trojan", "beacon", "c2"],
    category: IncidentCategory.MALWARE,
    severity: IncidentSeverity.HIGH,
    actions: ["Isolate endpoint", "Collect volatile memory", "Block command-and-control indicators", "Run EDR sweep"]
  }
];

const severityScore: Record<IncidentSeverity, number> = { LOW: 25, MEDIUM: 50, HIGH: 76, CRITICAL: 94 };

export function analyzeText(title: string, description: string): AiResult {
  const text = `${title} ${description}`.toLowerCase();
  const matches = rules
    .map((rule) => ({ rule, hits: rule.terms.filter((term) => text.includes(term)) }))
    .filter((item) => item.hits.length > 0)
    .sort((a, b) => severityScore[b.rule.severity] + b.hits.length - (severityScore[a.rule.severity] + a.hits.length));

  const best = matches[0]?.rule;
  const indicators = matches.flatMap((item) => item.hits);
  const classification = best?.category ?? IncidentCategory.OTHER;
  const predictedSeverity = best?.severity ?? (text.includes("urgent") || text.includes("suspicious") ? IncidentSeverity.MEDIUM : IncidentSeverity.LOW);
  const confidence = Math.min(96, Math.max(58, 60 + indicators.length * 9 + (predictedSeverity === IncidentSeverity.CRITICAL ? 10 : 0)));
  const defaultActions = ["Preserve evidence", "Document timeline", "Notify security team", "Monitor related systems"];
  const recommendedActions = [...new Set([...(best?.actions ?? defaultActions), "Create audit trail for all response actions"])];

  return {
    predictedSeverity,
    confidence,
    classification,
    reasoning:
      indicators.length > 0
        ? `Matched ${indicators.length} high-signal indicator(s): ${indicators.join(", ")}. Rule engine mapped the report to ${classification}.`
        : "No critical keyword pattern matched; assigned baseline severity and general investigation workflow.",
    keyIndicators: indicators,
    threatsDetected: indicators.includes("credential") || classification === IncidentCategory.PHISHING ? ["credential_theft"] : [classification.toLowerCase()],
    recommendedActions,
    isolationRequired: classification === IncidentCategory.RANSOMWARE || classification === IncidentCategory.MALWARE,
    credentialReset: classification === IncidentCategory.PHISHING || classification === IncidentCategory.DATA_BREACH || classification === IncidentCategory.SQL_INJECTION,
    ipBlocksRecommended: text.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g) ?? [],
    riskScore: severityScore[predictedSeverity] + Math.min(4, indicators.length) * 2
  };
}
