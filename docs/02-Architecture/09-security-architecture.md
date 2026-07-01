# Security Architecture – Multi‑Tenant SaaS Manufacturing ERP

---

## 1. Security Objectives
| Objective | Rationale |
|-----------|-----------|
| **Confidentiality** | Protect sensitive business data (financials, personal data, IP) from unauthorized access. |
| **Integrity** | Guarantee that data is not tampered with in transit or at rest. |
| **Availability** | Ensure the ERP remains reachable even under attack (DDoS, credential stuffing). |
| **Compliance** | Meet Indian regulations (GST, ISO 9001/27001, PDPA) and global standards (SOC 2). |
| **Tenant Isolation** | No data leakage between companies sharing the same platform. |

---

## 2. Identity & Access Management (IAM)
### 2.1 Authentication
- **Protocol**: OAuth 2.0 + OpenID Connect (OIDC) with **Authorization Code Flow** for web and mobile clients.
- **Identity Provider (IdP)**: Central **Auth Service** using **Keycloak** (self‑hosted, HA) integrated with LDAP/AD for on‑prem customers and social IdPs (Google, Microsoft) for SMBs.
- **Password Policies** – Minimum 12 characters, complexity, password‑history, expiration 90 days.
- **Session Tokens** – Short‑lived **JWT** (access token 15 min) and **Refresh Token** (7 days, rotate on use). Tokens are signed with **RSA‑256** keys rotated weekly.
- **MFA** – Time‑based One‑Time Password (TOTP) and optional SMS/WhatsApp OTP. MFA enrollment enforced for admin roles; optional for regular users.
- **Device Trust** – Device fingerprint stored; suspicious device triggers step‑up MFA.

### 2.2 Authorization & Permission Model
- **RBAC** – Roles (`Admin`, `Manager`, `Operator`, `Viewer`, `CustomRole`). Roles are tenant‑scoped.
- **ABAC** – Attribute‑Based Access Control for fine‑grained policies (e.g., `user.department == resource.department`).
- **Permission Store** – PostgreSQL table `tenant_permissions` holding mappings `role -> permission -> resource`. Cached in Redis for fast lookup.
- **Policy Evaluation** – Performed by a **Policy Decision Point (PDP)** (OPA – Open Policy Agent) consulted by each micro‑service via a gRPC call.
- **Least‑Privilege** – Default role `Viewer` has read‑only access; additional permissions must be explicitly granted.

---

## 3. Session Management
- **Stateless Sessions** – All session data encoded in JWT; no server‑side session store required.
- **Refresh Token Rotation** – Each refresh invalidates the previous token; replay detection via a Redis blacklist.
- **Session Revocation** – Admin can purge all tokens for a tenant by rotating the signing key; active tokens become invalid.
- **Idle Timeout** – Inactive web sessions auto‑log out after 30 minutes; configurable per tenant.

---

## 4. Encryption & Key Management
| Layer | Technique |
|-------|-----------|
| **Data in Transit** | TLS 1.3 with strong cipher suites; mutual TLS for internal service‑to‑service calls.
| **Data at Rest – DB** | Transparent Data Encryption (TDE) using cloud‑managed CMKs (AWS KMS / Azure Key Vault). Row‑level encryption for PII columns (SSN, bank account) using per‑tenant envelope keys.
| **Data at Rest – Object Store** | Server‑side encryption (SSE‑S3) with customer‑managed keys; bucket policies enforce tenant prefixes.
| **Secrets** | All secrets (client secrets, API keys) stored in a Vault (HashiCorp Vault) with dynamic lease rotation.
| **Key Rotation** | Master keys rotated quarterly; automatic re‑encryption of affected data via background job.

---

## 5. Auditing & Logging
### 5.1 Audit Trail
- **Event Types** – Logins, logout, MFA challenge, permission changes, data read/write, configuration changes, admin actions.
- **Immutable Store** – Append‑only Kafka topic `audit-log-{tenantId}` → persisted to S3 as Parquet (encrypted). Retention 7 years for financial events, 2 years for others.
- **Schema**:
```json
{
  "auditId": "uuid",
  "tenantId": "string",
  "userId": "string",
  "eventType": "login|permission_change|data_access|...",
  "resource": "resource_path",
  "detail": "free_text",
  "timestamp": "ISO8601",
  "ip": "string",
  "userAgent": "string"
}
```
- **Search API** – GraphQL endpoint with role‑based filtering; only admins can query audit logs.

### 5.2 Application & Infrastructure Logs
- **Centralized Logging** – Fluent Bit ships logs to Elasticsearch cluster; indices partitioned by tenant.
- **Log Levels** – INFO for business events, WARN for anomalies, ERROR for failures.
- **Retention** – 30 days for standard logs, 180 days for security‑relevant logs.
- **Alerting** – Security‑related patterns (failed logins, token misuse) generate alerts via Prometheus Alertmanager → Notification system.

---

## 6. Rate Limiting & DDoS Protection
- **API Gateway** – Envoy/Traefik with per‑tenant token bucket limiting (e.g., 1000 req/min for free tier, 10 000 req/min for enterprise).
- **Burst Protection** – Leaky‑bucket algorithm to absorb traffic spikes.
- **IP Reputation** – Integration with Cloudflare/ AWS WAF to block known malicious IPs.
- **Credential Stuffing** – Account‑lockout after 5 failed login attempts; exponential back‑off on subsequent attempts.
- **Global Rate Limits** – Separate limits for auth endpoints (login, token refresh) to protect against password‑spray attacks.

---

## 7. Backup & Disaster Recovery
- **Database Backups** – Continuous Point‑In‑Time Recovery (PITR) via PostgreSQL logical replication; daily full backup stored in encrypted S3 bucket with cross‑region replication.
- **Object Store Backups** – Versioned bucket with lifecycle rules; retain 90 days of versions.
- **Configuration & Secrets** – Snapshots of Vault and Kubernetes secrets stored in encrypted backup vault.
- **Recovery Testing** – Quarterly simulated restore drills; automated verification scripts.
- **RTO / RPO** – Target RTO = 15 minutes, RPO = 5 minutes for critical services.

---

## 8. Security Governance & Compliance
- **Policy Framework** – Align with ISO 27001 Annex A controls, SOC 2 Trust Service Criteria, and Indian Data Protection rules.
- **Regular Assessments** – Quarterly penetration testing, annual third‑party audits.
- **Security Awareness** – Mandatory training for tenant admins on phishing, password hygiene, MFA.
- **Incident Response** – Runbook integrated with SIEM (Splunk) and ticketing (Jira); SLA 4 hours for initial response.
- **Data Residency** – Tenants can select region (e.g., India‑central) – all data stores are region‑locked.

---

## 9. Component Interaction Diagram
```
User ↔ Auth Service (OAuth2/OIDC) ↔ Keycloak
   │                     │
   ▼                     ▼
API Gateway (Rate Limiting) → micro‑services (RBAC/ABAC via OPA) → Data Store
   │                     │                 │
   ▼                     ▼                 ▼
Notification Service   Audit Service      Backup Service
```
- All inter‑service traffic encrypted via mTLS.
- Audit and Log streams flow to Kafka and then to immutable storage.

---

## 10. Scaling & High Availability
- **Auth Service** – Stateless, deployed across 3 AZs behind a load balancer; session tokens are JWT‑based.
- **OPA Policy Agents** – Sidecar per service, auto‑scale with Kubernetes Horizontal Pod Autoscaler.
- **Vault** – HA cluster with Raft storage, sealed/unsealed automatically.
- **Key Management** – Cloud‑managed CMKs with automatic rotation.
- **Monitoring** – Prometheus metrics for auth latency, token revocation errors, rate‑limit violations; Grafana dashboards per tenant.

---

*Prepared by the Chief Software Architect – June 2026*
