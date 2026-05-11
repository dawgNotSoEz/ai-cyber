export type Role = "ADMIN" | "ANALYST" | "REPORTER";
export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type Status = "REPORTED" | "UNDER_REVIEW" | "INVESTIGATING" | "CONTAINED" | "RESOLVED" | "CLOSED";
export type Category =
  | "PHISHING"
  | "MALWARE"
  | "RANSOMWARE"
  | "DATA_BREACH"
  | "WEB_ATTACK"
  | "NETWORK_INTRUSION"
  | "SOCIAL_ENGINEERING"
  | "CREDENTIAL_THEFT"
  | "INSIDER_THREAT"
  | "DDOS"
  | "SQL_INJECTION"
  | "OTHER";

export type User = {
  id: string;
  email: string;
  fullName: string;
  organization?: string;
  role: Role;
  isActive?: boolean;
};

export type AIReport = {
  id: string;
  predictedSeverity: Severity;
  confidence: number;
  classification: Category;
  reasoning: string;
  recommendedActions: string[];
};

export type Evidence = {
  id: string;
  originalName: string;
  fileName: string;
  fileHash: string;
  hashAlgorithm: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
  chainOfCustody: Array<{ userId: string; action: string; timestamp: string; hashAlgorithm?: string }>;
};

export type Incident = {
  id: string;
  incidentId: string;
  title: string;
  description: string;
  category: Category;
  severity: Severity;
  status: Status;
  riskScore: number;
  createdAt: string;
  updatedAt: string;
  createdBy?: Pick<User, "id" | "fullName" | "email">;
  assignedAnalyst?: Pick<User, "id" | "fullName" | "email">;
  aiReports?: AIReport[];
  evidence?: Evidence[];
  investigationNotes?: string;
};
