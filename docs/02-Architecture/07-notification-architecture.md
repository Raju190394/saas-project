# Notification Architecture – Multi‑Tenant SaaS Manufacturing ERP

---

## 1. High‑Level Overview
The **Notification Subsystem** is a fully asynchronous, event‑driven service that delivers messages to end‑users and external systems across many channels (Email, SMS, WhatsApp, Push, In‑App).  It is built on a **central Event Bus** (Kafka) that decouples producers (core ERP services, workflow engine, billing) from consumers (channel adapters).  Every notification passes through a **Template Engine**, is queued, retried on failure, and finally persisted for audit.

```
Core Services → Event Bus (Kafka) → Notification Service → Channel Adapters
                                            │
                                            ├─ Template Engine
                                            ├─ Retry & DLQ
                                            └─ Audit Store (S3/Parquet)
```

All components are **tenant‑scoped**; the tenant identifier travels in the message header and is used for routing, throttling, and branding.

---

## 2. Event Bus (Kafka)
| Aspect | Detail |
|--------|--------|
| **Technology** | Apache Kafka (Confluent Cloud or self‑managed) |
| **Topic Design** | `notification-{tenantId}` (partitioned by `tenantId` for strict isolation) |
| **Message Schema** | Avro schema stored in Schema Registry – includes `notificationId`, `tenantId`, `channel`, `templateId`, `payload`, `metadata` |
| **Ordering** | Guarantees per‑tenant order; critical for sequential alerts (e.g., approval → escalation). |
| **Retention** | 7 days for live processing; archived to S3 after 30 days for compliance. |
| **Security** | TLS 1.3, SASL‑SCRAM, ACLs per tenant (read/write enforced by the gateway). |

Producers publish a **Notification Event** whenever a business event occurs (state change, invoice generated, low stock, etc.).

---

## 3. Template Engine
- **Purpose:** Render a channel‑specific message from a **template** populated with runtime variables.
- **Storage:** Templates are JSON objects stored in the **Template Store** (PostgreSQL‑Citus `tenant_templates` table) – versioned and tenant‑scoped.
- **Engine:** Mustache‑style renderer (fast, logic‑less) running inside a sandboxed container.
- **Variables:** `{{user.name}}`, `{{order.id}}`, `{{tenant.brand.logoUrl}}`, etc.
- **Preview UI:** Admin console shows a live preview for each channel before activation.

---

## 4. Channel Adapters
| Channel | Adapter Service | Provider | Delivery Guarantees |
|---------|----------------|----------|--------------------|
| **Email** | `email‑adapter` (SMTP) | SendGrid / Amazon SES | At‑least‑once, bounce handling via webhooks |
| **SMS** | `sms‑adapter` | Twilio / Karix | At‑least‑once, delivery receipt webhook |
| **WhatsApp** | `whatsapp‑adapter` | Twilio API for WhatsApp | At‑least‑once, read receipt optional |
| **Push** (mobile/web) | `push‑adapter` | Firebase Cloud Messaging (FCM) / Apple APNs | At‑least‑once, token management |
| **In‑App** | `inapp‑adapter` (WebSocket) | Internal real‑time hub (SignalR) | Real‑time, persistent in UI store |

Each adapter consumes from the **notification queue**, requests the **Template Engine** for rendered content, and sends the message via the third‑party provider.  Failures are reported back to the queue (see Retry section).

---

## 5. Queue & Retry Logic
1. **Primary Queue** – Kafka topic `notification-{tenantId}` with **at‑least‑once** semantics.
2. **Consumer Group** – Each channel adapter runs as a consumer group; offsets are committed only after a successful send.
3. **Retry Policy** – Exponential back‑off (1 s, 5 s, 30 s, 5 min, 30 min). After 5 attempts the message is moved to a **Dead‑Letter Queue (DLQ)** `notification‑dlq-{tenantId}`.
4. **DLQ Monitoring** – Dashboard alerts ops when DLQ size > threshold; manual re‑processing or escalation via ticket system.
5. **Idempotency** – Message includes a deterministic `notificationId`; adapters store a hash of sent IDs (Redis TTL) to avoid duplicate sends on retry.

---

## 6. Throttling & Rate Limits
- **Per‑Tenant Quotas** – Configurable in **Tenant Settings** (e.g., max 10 000 emails/month, 5 000 SMS). The **Rate Limiter** inspects the event before enqueuing.
- **Channel‑Specific Limits** – Respect provider limits (e.g., 1 000 SMS/min). The adapter implements token‑bucket throttling.
- **Burst Handling** – Queue buffering smooths spikes; back‑pressure to producers via optional *notification‑drop* header when limits are exceeded.

---

## 7. Auditing & History
- Every send attempt (success or failure) creates an **Audit Record** persisted to an append‑only log (Kafka `notification‑audit` → S3 Parquet).
- **Schema**:
```json
{
  "notificationId": "uuid",
  "tenantId": "string",
  "channel": "email|sms|whatsapp|push|inapp",
  "templateId": "string",
  "status": "sent|failed|queued|retry",
  "attempt": 1,
  "timestamp": "ISO8601",
  "providerMessageId": "string|null",
  "error": "string|null"
}
```
- **History API** – `/notifications/{id}/history` returns chronological audit entries; supports filters (status, date, channel).
- **Retention** – 7 years for financial‑related notifications (invoicing, GST), 2 years for operational alerts.

---

## 8. Branding & Localization
- **Tenant Branding** – Templates can reference `{{tenant.brand.logoUrl}}`, `{{tenant.brand.primaryColor}}`.
- **Multi‑Language** – Template Store holds language variants (`en`, `hi`, `ta`, etc.). The renderer picks the user’s locale (from profile) at runtime.
- **Dynamic Content** – Variables can include computed values (e.g., tax amount) via the **Rule Engine** before rendering.

---

## 9. Governance & Extensibility
- **Marketplace Templates** – Pre‑built notification bundles (e.g., *GST Invoice Email*, *Production Order Release SMS*) are packaged as JSON and can be installed with a click.
- **Sandboxed DSL** – Templates execute in a sandbox; no arbitrary code execution.
- **Admin UI** – Low‑code editor for creating/editing templates, assigning channels, and configuring retry policies.
- **Versioning** – Each change creates a new `templateVersion`; existing notifications retain the version they were generated with.

---

## 10. Scaling & Performance
- **Horizontal Scaling** – Adapter services are stateless; Kubernetes Horizontal Pod Autoscaler (HPA) scales based on queue lag metrics.
- **Low Latency** – In‑App push uses WebSocket; other channels are asynchronous but aim for sub‑second processing under normal load.
- **Observability** – Prometheus metrics (`notifications_sent_total`, `notifications_failed_total`, `queue_lag_seconds`) and Grafana dashboards per tenant.
- **Fault Isolation** – Tenant‑specific Kafka partitions, Redis keys, and S3 prefixes prevent cross‑tenant impact.

---

*Prepared by the Chief Software Architect – June 2026*
