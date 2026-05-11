# SentinelX - REST API Specification v1.0

## API Overview

**Base URL**: `https://api.sentinelx.com/api/v1`  
**Protocol**: HTTPS only  
**Content-Type**: `application/json`  
**Version**: v1.0  
**Authentication**: JWT Bearer Token

---

## 1. Authentication Endpoints

### 1.1 User Registration

**Endpoint**: `POST /auth/register`

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!@#",
  "password_confirm": "SecurePass123!@#",
  "full_name": "John Doe",
  "organization": "Acme Corp"
}
```

**Validation Rules**:
- Email: Valid format, unique in database
- Password: Min 12 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char
- Full name: 2-255 characters
- Organization: 2-255 characters

**Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "id": "usr_abc123",
    "email": "user@example.com",
    "full_name": "John Doe",
    "organization": "Acme Corp",
    "role": "REPORTER",
    "email_verified": false,
    "created_at": "2024-01-15T10:30:00Z"
  },
  "message": "Registration successful. Check email for verification link."
}
```

**Error Responses**:
- 400: Validation failed
- 409: Email already exists
- 422: Weak password

---

### 1.2 User Login

**Endpoint**: `POST /auth/login`

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!@#",
  "remember_me": false
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "usr_abc123",
      "email": "user@example.com",
      "full_name": "John Doe",
      "role": "ANALYST",
      "permissions": ["view_incidents", "assign_incidents", "upload_evidence"]
    },
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "token_type": "Bearer",
    "expires_in": 900
  },
  "message": "Login successful"
}
```

**Headers**:
```
Set-Cookie: refresh_token=<token>; HttpOnly; Secure; SameSite=Strict; Max-Age=604800
```

**Error Responses**:
- 400: Invalid credentials
- 401: Account not verified
- 429: Too many login attempts (brute-force)
- 423: Account locked (temporarily)

**Rate Limiting**: 5 failed attempts → 15 min lockout

---

### 1.3 Logout

**Endpoint**: `POST /auth/logout`

**Headers Required**:
```
Authorization: Bearer <access_token>
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### 1.4 Refresh Access Token

**Endpoint**: `POST /auth/refresh-token`

**Request Body**:
```json
{
  "refresh_token": "<refresh_token_from_cookie>"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "token_type": "Bearer",
    "expires_in": 900
  }
}
```

**Error Responses**:
- 401: Invalid or expired refresh token
- 401: Refresh token revoked

---

### 1.5 Forgot Password

**Endpoint**: `POST /auth/forgot-password`

**Request Body**:
```json
{
  "email": "user@example.com"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Password reset link sent to email. Valid for 1 hour."
}
```

---

### 1.6 Reset Password

**Endpoint**: `POST /auth/reset-password`

**Request Body**:
```json
{
  "token": "<reset_token_from_email>",
  "password": "NewSecurePass123!@#",
  "password_confirm": "NewSecurePass123!@#"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Password reset successfully. Please login with new password."
}
```

**Error Responses**:
- 400: Invalid or expired token
- 422: Weak password

---

### 1.7 Verify Email

**Endpoint**: `GET /auth/verify-email/:token`

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Email verified successfully"
}
```

---

## 2. User Management Endpoints

### 2.1 Get All Users

**Endpoint**: `GET /users`

**Query Parameters**:
```
?page=1&limit=20&role=ANALYST&search=john&sort=-created_at&is_active=true
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "usr_abc123",
      "email": "john@example.com",
      "full_name": "John Doe",
      "organization": "Acme Corp",
      "role": {
        "id": "role_analyst",
        "name": "ANALYST"
      },
      "is_active": true,
      "created_at": "2024-01-10T08:30:00Z",
      "last_login": "2024-01-15T14:20:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  }
}
```

**Required Permissions**: `ADMIN` role

---

### 2.2 Get User by ID

**Endpoint**: `GET /users/:id`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "usr_abc123",
    "email": "john@example.com",
    "full_name": "John Doe",
    "organization": "Acme Corp",
    "profile_picture_url": "https://...",
    "role": {
      "id": "role_analyst",
      "name": "ANALYST",
      "permissions": ["view_incidents", "assign_incidents"]
    },
    "is_active": true,
    "email_verified": true,
    "failed_login_attempts": 0,
    "last_login": "2024-01-15T14:20:00Z",
    "created_at": "2024-01-10T08:30:00Z"
  }
}
```

---

### 2.3 Update User Profile

**Endpoint**: `PUT /users/:id`

**Request Body**:
```json
{
  "full_name": "John Doe Updated",
  "profile_picture_url": "https://example.com/pic.jpg",
  "organization": "Acme Corp New"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "usr_abc123",
    "full_name": "John Doe Updated",
    "updated_at": "2024-01-15T15:45:00Z"
  },
  "message": "Profile updated successfully"
}
```

---

### 2.4 Change Password

**Endpoint**: `PUT /users/:id/change-password`

**Request Body**:
```json
{
  "current_password": "OldPass123!@#",
  "new_password": "NewPass456!@#",
  "new_password_confirm": "NewPass456!@#"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

---

### 2.5 Change User Role (Admin Only)

**Endpoint**: `PUT /users/:id/role`

**Request Body**:
```json
{
  "role_id": "role_analyst"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "usr_abc123",
    "role": {
      "id": "role_analyst",
      "name": "ANALYST"
    },
    "updated_at": "2024-01-15T16:00:00Z"
  },
  "message": "User role updated successfully"
}
```

**Required Permissions**: `ADMIN` role

---

### 2.6 Deactivate User (Admin Only)

**Endpoint**: `PUT /users/:id/deactivate`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "usr_abc123",
    "is_active": false,
    "updated_at": "2024-01-15T16:05:00Z"
  },
  "message": "User deactivated successfully"
}
```

---

### 2.7 Delete User (Admin Only)

**Endpoint**: `DELETE /users/:id`

**Response** (204 No Content)

---

## 3. Incident Management Endpoints

### 3.1 Create Incident

**Endpoint**: `POST /incidents`

**Request Body**:
```json
{
  "title": "Phishing Campaign Detected",
  "description": "Suspicious emails received from fake-paypal.com",
  "category": "PHISHING",
  "severity": "HIGH"
}
```

**Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "id": "inc_xyz789",
    "incident_id_display": "INC-2024-001",
    "title": "Phishing Campaign Detected",
    "description": "Suspicious emails received from fake-paypal.com",
    "category": "PHISHING",
    "severity": "HIGH",
    "status": "REPORTED",
    "risk_score": 78.5,
    "created_by": {
      "id": "usr_abc123",
      "full_name": "John Doe"
    },
    "ai_report": {
      "predicted_severity": "HIGH",
      "confidence": 92,
      "classification": "PHISHING",
      "recommended_actions": [
        "Block sender domain",
        "Alert users",
        "Collect email samples"
      ]
    },
    "created_at": "2024-01-15T10:30:00Z"
  },
  "message": "Incident created successfully"
}
```

**Auto-generated Fields**:
- `incident_id_display` - INC-YYYY-NNNNN format
- `ai_report` - Automatically analyzed
- `risk_score` - Calculated by AI
- `severity` - Can be overridden from prediction

---

### 3.2 Get All Incidents (List)

**Endpoint**: `GET /incidents`

**Query Parameters**:
```
?page=1&limit=20&status=INVESTIGATING&severity=CRITICAL&assigned_analyst_id=usr_123&search=malware&sort=-created_at&start_date=2024-01-01&end_date=2024-01-31
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "inc_xyz789",
      "incident_id_display": "INC-2024-001",
      "title": "Phishing Campaign Detected",
      "category": "PHISHING",
      "severity": "HIGH",
      "status": "INVESTIGATING",
      "risk_score": 78.5,
      "created_by": {
        "id": "usr_abc123",
        "full_name": "John Doe"
      },
      "assigned_analyst": {
        "id": "usr_def456",
        "full_name": "Jane Smith"
      },
      "created_at": "2024-01-15T10:30:00Z",
      "updated_at": "2024-01-15T14:20:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 156,
    "pages": 8
  },
  "filters_applied": {
    "status": "INVESTIGATING",
    "severity": "CRITICAL"
  }
}
```

---

### 3.3 Get Incident by ID

**Endpoint**: `GET /incidents/:id`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "inc_xyz789",
    "incident_id_display": "INC-2024-001",
    "title": "Phishing Campaign Detected",
    "description": "Suspicious emails received from fake-paypal.com",
    "category": "PHISHING",
    "severity": "HIGH",
    "status": "INVESTIGATING",
    "risk_score": 78.5,
    "created_by": {
      "id": "usr_abc123",
      "full_name": "John Doe"
    },
    "assigned_analyst": {
      "id": "usr_def456",
      "full_name": "Jane Smith"
    },
    "assigned_at": "2024-01-15T11:00:00Z",
    "due_date": "2024-01-22T00:00:00Z",
    "evidence": [
      {
        "id": "evi_123",
        "file_name": "phishing-email.eml",
        "file_size": 45678,
        "mime_type": "message/rfc822",
        "file_hash": "abc123...",
        "uploaded_by": {
          "id": "usr_abc123",
          "full_name": "John Doe"
        },
        "upload_time": "2024-01-15T10:35:00Z"
      }
    ],
    "ai_report": {
      "id": "air_456",
      "predicted_severity": "HIGH",
      "confidence": 92,
      "classification": "PHISHING",
      "reasoning": "Email pattern matches known phishing campaigns",
      "key_indicators": ["suspicious_domain", "urgency_language"],
      "threats_detected": ["credential_theft", "data_exfiltration"],
      "recommended_actions": [
        "Block sender domain fake-paypal.com",
        "Alert all users",
        "Preserve email samples for analysis",
        "Check for compromised credentials"
      ],
      "isolation_required": false,
      "credential_reset": true,
      "ip_blocks_recommended": ["192.168.1.100"]
    },
    "investigation_notes": "Found 150 similar emails from same domain",
    "containment_actions": [
      "Blocked domain on email gateway",
      "Alerted users"
    ],
    "remediation_actions": [
      "Password reset campaign initiated",
      "Phishing awareness email sent"
    ],
    "chain_of_custody": [
      {
        "user": "John Doe",
        "action": "Created incident",
        "timestamp": "2024-01-15T10:30:00Z"
      },
      {
        "user": "Jane Smith",
        "action": "Assigned incident",
        "timestamp": "2024-01-15T11:00:00Z"
      }
    ],
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T14:20:00Z"
  }
}
```

---

### 3.4 Update Incident

**Endpoint**: `PUT /incidents/:id`

**Request Body**:
```json
{
  "title": "Phishing Campaign Detected - Updated",
  "description": "Updated description with more details",
  "severity": "CRITICAL",
  "investigation_notes": "Found connection to APT group",
  "containment_actions": ["Email gateway rule updated"]
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "inc_xyz789",
    "title": "Phishing Campaign Detected - Updated",
    "updated_at": "2024-01-15T15:45:00Z"
  },
  "message": "Incident updated successfully"
}
```

---

### 3.5 Assign Incident

**Endpoint**: `PUT /incidents/:id/assign`

**Request Body**:
```json
{
  "assigned_analyst_id": "usr_def456",
  "due_date": "2024-01-22T18:00:00Z",
  "notes": "Priority investigation needed"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "inc_xyz789",
    "assigned_analyst": {
      "id": "usr_def456",
      "full_name": "Jane Smith",
      "email": "jane@example.com"
    },
    "assigned_at": "2024-01-15T16:00:00Z",
    "due_date": "2024-01-22T18:00:00Z"
  },
  "message": "Incident assigned successfully"
}
```

**Triggers**:
- Email notification to analyst
- In-app notification
- Audit log entry

---

### 3.6 Update Incident Status

**Endpoint**: `PUT /incidents/:id/status`

**Request Body**:
```json
{
  "status": "INVESTIGATING",
  "notes": "Investigation started"
}
```

**Valid Status Transitions**:
```
REPORTED → UNDER_REVIEW
UNDER_REVIEW → INVESTIGATING
INVESTIGATING → CONTAINED
CONTAINED → RESOLVED
RESOLVED → CLOSED
(Any) → CLOSED (by admin)
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "inc_xyz789",
    "status": "INVESTIGATING",
    "updated_at": "2024-01-15T16:10:00Z"
  },
  "message": "Status updated successfully"
}
```

---

### 3.7 Close Incident

**Endpoint**: `PUT /incidents/:id/close`

**Request Body**:
```json
{
  "resolution_notes": "Issue resolved. Domain blocked and users notified.",
  "findings": "Campaign linked to APT-28 group"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "inc_xyz789",
    "status": "CLOSED",
    "resolved_at": "2024-01-20T14:30:00Z",
    "closed_at": "2024-01-20T14:30:00Z"
  }
}
```

---

### 3.8 Delete Incident (Admin Only)

**Endpoint**: `DELETE /incidents/:id`

**Response** (204 No Content)

---

## 4. Evidence Management Endpoints

### 4.1 Upload Evidence

**Endpoint**: `POST /evidence/upload`

**Request Type**: `multipart/form-data`

**Request Body**:
```
file: <binary file>
incident_id: inc_xyz789
description: "Phishing email header analysis"
tags: ["email", "phishing", "malicious"]
```

**Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "id": "evi_abc123",
    "incident_id": "inc_xyz789",
    "file_name": "phishing-email.eml",
    "file_size": 45678,
    "mime_type": "message/rfc822",
    "file_hash": "a1b2c3d4e5f6...",
    "hash_algorithm": "SHA256",
    "uploaded_by": {
      "id": "usr_abc123",
      "full_name": "John Doe"
    },
    "upload_time": "2024-01-15T10:35:00Z",
    "file_path": "s3://evidence/2024/01/evi_abc123.eml",
    "chain_of_custody": [
      {
        "user": "John Doe",
        "action": "Uploaded",
        "timestamp": "2024-01-15T10:35:00Z"
      }
    ]
  }
}
```

**Supported File Types**:
- Images: .jpg, .png, .gif, .bmp
- Documents: .pdf, .doc, .docx, .txt
- Logs: .log, .txt, .csv
- Archives: .zip, .tar, .gz
- Other: .eml, .msg

**Max File Size**: 500 MB

---

### 4.2 Get Evidence for Incident

**Endpoint**: `GET /evidence/incident/:incident_id`

**Query Parameters**:
```
?page=1&limit=20&sort=-upload_time
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "evi_abc123",
      "file_name": "phishing-email.eml",
      "file_size": 45678,
      "mime_type": "message/rfc822",
      "file_hash": "a1b2c3d4e5f6...",
      "uploaded_by": {
        "id": "usr_abc123",
        "full_name": "John Doe"
      },
      "upload_time": "2024-01-15T10:35:00Z",
      "description": "Phishing email header analysis",
      "tags": ["email", "phishing", "malicious"]
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 5
  }
}
```

---

### 4.3 Verify Evidence Integrity

**Endpoint**: `GET /evidence/:id/verify`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "evi_abc123",
    "file_hash": "a1b2c3d4e5f6...",
    "hash_algorithm": "SHA256",
    "integrity_verified": true,
    "verification_timestamp": "2024-01-15T15:00:00Z",
    "chain_of_custody": [
      {
        "user": "John Doe",
        "action": "Uploaded",
        "timestamp": "2024-01-15T10:35:00Z"
      },
      {
        "user": "Jane Smith",
        "action": "Reviewed",
        "timestamp": "2024-01-15T11:00:00Z"
      }
    ]
  }
}
```

---

### 4.4 Delete Evidence

**Endpoint**: `DELETE /evidence/:id`

**Response** (204 No Content)

---

## 5. AI Analysis Endpoints

### 5.1 Analyze Incident (Manual)

**Endpoint**: `POST /ai/analyze`

**Request Body**:
```json
{
  "incident_id": "inc_xyz789"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "air_456",
    "incident_id": "inc_xyz789",
    "predicted_severity": "HIGH",
    "confidence": 92,
    "classification": "PHISHING",
    "reasoning": "Email pattern matches known phishing campaigns. Domain registration age suggests malicious intent.",
    "key_indicators": [
      "suspicious_domain",
      "urgency_language",
      "spoofed_branding",
      "fake_cta"
    ],
    "threats_detected": [
      "credential_theft",
      "data_exfiltration"
    ],
    "recommended_actions": [
      "Block sender domain fake-paypal.com",
      "Alert all users immediately",
      "Preserve email samples for forensic analysis",
      "Check logs for compromised credentials",
      "Initiate incident response protocol"
    ],
    "isolation_required": false,
    "credential_reset": true,
    "ip_blocks_recommended": ["192.168.1.100", "203.0.113.45"]
  }
}
```

---

### 5.2 Get AI Report for Incident

**Endpoint**: `GET /ai/report/:incident_id`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "air_456",
    "incident_id": "inc_xyz789",
    "predicted_severity": "HIGH",
    "confidence": 92,
    "classification": "PHISHING",
    // ... full report data
  }
}
```

---

## 6. Analytics & Dashboard Endpoints

### 6.1 Dashboard Statistics

**Endpoint**: `GET /analytics/dashboard/stats`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "incidents": {
      "total": 456,
      "open": 89,
      "critical": 12,
      "high": 34,
      "medium": 45,
      "low": 366
    },
    "this_month": {
      "new_incidents": 67,
      "resolved": 45,
      "average_resolution_time_hours": 24.5
    },
    "analyst_performance": [
      {
        "id": "usr_def456",
        "name": "Jane Smith",
        "assigned": 25,
        "resolved": 20,
        "average_time_hours": 18.5,
        "rating": 4.8
      }
    ],
    "severity_distribution": {
      "CRITICAL": 12,
      "HIGH": 34,
      "MEDIUM": 45,
      "LOW": 366
    },
    "category_distribution": {
      "PHISHING": 120,
      "MALWARE": 89,
      "DATA_BREACH": 45,
      "RANSOMWARE": 34,
      "OTHER": 168
    }
  }
}
```

---

### 6.2 Incident Trends

**Endpoint**: `GET /analytics/incident-trends`

**Query Parameters**:
```
?days=30&group_by=day
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "trend": [
      {
        "date": "2024-01-15",
        "incidents_created": 12,
        "incidents_resolved": 8,
        "critical_count": 2
      },
      {
        "date": "2024-01-16",
        "incidents_created": 15,
        "incidents_resolved": 10,
        "critical_count": 3
      }
    ]
  }
}
```

---

### 6.3 Analyst Performance

**Endpoint**: `GET /analytics/analyst-performance`

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "analyst_id": "usr_def456",
      "analyst_name": "Jane Smith",
      "assigned_incidents": 25,
      "resolved_incidents": 20,
      "average_resolution_time": 18.5,
      "critical_incidents_handled": 8,
      "rating": 4.8,
      "performance_trend": "up"
    }
  ]
}
```

---

## 7. Audit Log Endpoints

### 7.1 Get Audit Logs

**Endpoint**: `GET /audit/logs`

**Query Parameters**:
```
?page=1&limit=20&action=LOGIN&user_id=usr_123&entity_type=Incident&start_date=2024-01-01&end_date=2024-01-31&sort=-timestamp
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "aud_789",
      "user": {
        "id": "usr_abc123",
        "full_name": "John Doe"
      },
      "action": "CREATE_INCIDENT",
      "entity_type": "Incident",
      "entity_id": "inc_xyz789",
      "old_values": null,
      "new_values": {
        "title": "Phishing Campaign",
        "severity": "HIGH"
      },
      "ip_address": "203.0.113.42",
      "user_agent": "Mozilla/5.0...",
      "timestamp": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1250
  }
}
```

---

### 7.2 Export Audit Logs

**Endpoint**: `POST /audit/export`

**Request Body**:
```json
{
  "format": "csv",
  "start_date": "2024-01-01",
  "end_date": "2024-01-31"
}
```

**Response** (200 OK):
```
Downloads CSV file: audit_logs_2024_01.csv
```

---

## 8. Global Search Endpoint

### 8.1 Global Search

**Endpoint**: `GET /incidents/search/global`

**Query Parameters**:
```
?q=phishing&category=PHISHING&severity=HIGH&status=OPEN&limit=50
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "incidents": [
      {
        "id": "inc_xyz789",
        "incident_id_display": "INC-2024-001",
        "title": "Phishing Campaign Detected",
        "category": "PHISHING",
        "severity": "HIGH",
        "match_score": 0.95
      }
    ],
    "total_results": 23,
    "search_time_ms": 245
  }
}
```

---

## 9. Standard Response Format

### Success Response (2xx)

```json
{
  "success": true,
  "data": {...},
  "message": "Operation successful",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Error Response (4xx, 5xx)

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Paginated Response

```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "pages": 8,
    "has_next": true,
    "has_prev": false
  }
}
```

---

## 10. HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 204 | No Content |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 422 | Unprocessable Entity |
| 429 | Too Many Requests |
| 500 | Internal Server Error |
| 502 | Bad Gateway |
| 503 | Service Unavailable |

---

## 11. Rate Limiting

**Global Limits**:
- Default: 100 requests/minute per user
- Authentication: 5 requests/minute per IP
- Upload: 10 requests/minute per user

**Headers**:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1705316400
```

---

## 12. Authentication Headers

**All Protected Endpoints Require**:
```
Authorization: Bearer <access_token>
```

**Example**:
```
GET /api/v1/incidents HTTP/1.1
Host: api.sentinelx.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
```

---

## 13. Error Codes Reference

| Code | Description |
|------|-------------|
| VALIDATION_ERROR | Request validation failed |
| UNAUTHORIZED | Missing or invalid auth token |
| FORBIDDEN | User lacks permissions |
| NOT_FOUND | Resource not found |
| CONFLICT | Resource conflict (e.g., duplicate email) |
| RATE_LIMIT_EXCEEDED | Too many requests |
| INTERNAL_ERROR | Server error |
| INVALID_FILE_TYPE | Uploaded file not supported |
| FILE_TOO_LARGE | File exceeds size limit |
| INVALID_STATUS_TRANSITION | Cannot transition to that status |
| ACCOUNT_LOCKED | Account temporarily locked |
| EMAIL_UNVERIFIED | Email not verified |

---

*Last Updated: May 11, 2024*  
*API Version: v1.0*
