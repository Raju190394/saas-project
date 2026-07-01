# Deployment Architecture – Multi‑Tenant SaaS Manufacturing ERP

---

## 1. Cloud Platform Choice
- **Primary Provider**: Amazon Web Services (AWS) – mature ecosystem, global regions, strong compliance (ISO 27001, SOC 2, Indian Data Residency).
- **Multi‑Region Strategy**: Core services deployed in **ap‑south‑1 (Mumbai)** for latency to Indian MSMEs, with **secondary standby region** (ap‑southeast‑1 Singapore) for disaster recovery.
- **Infrastructure as Code**: All resources defined in **Terraform** (v1.5+) stored in a dedicated GitOps repo; workspaces per environment (`dev`, `staging`, `prod`).

---

## 2. Compute & Orchestration
| Component | Service | Reason |
|-----------|---------|--------|
| **Container Runtime** | Amazon Elastic Kubernetes Service (EKS) | Managed K8s, auto‑scaling, native IAM integration, supports multi‑AZ deployment. |
| **Serverless Functions** | AWS Lambda (for lightweight adapters, webhook handlers) | Pay‑per‑use, fast cold‑start for event‑driven tasks. |
| **Batch Jobs** | AWS Batch / Fargate Jobs | Heavy‑weight ETL, report generation, backup tasks. |

All micro‑services are packaged as **Docker images** stored in **Amazon ECR** (private registry) and deployed via **Argo CD** (GitOps) to the EKS clusters.

---

## 3. Storage Layers
### 3.1 Relational Data (Transactional)
- **Amazon Aurora PostgreSQL (Citus extension)** – horizontally scalable, multi‑tenant sharding, strong ACID guarantees, native PostgreSQL compatibility.
- **Encryption** – TDE with AWS KMS‑managed CMKs, plus per‑tenant envelope keys for PII columns.

### 3.2 In‑Memory Data (Cache / Session)
- **Amazon ElastiCache for Redis (Cluster mode)** – low‑latency reads for master‑data, KPI store, rate‑limit counters, and session blacklists.
- **Persistence** – AOF (Append‑Only File) with daily snapshots to S3 for durability.

### 3.3 Message Queue / Event Bus
- **Amazon Managed Streaming for Apache Kafka (MSK)** – central event bus for CDC, notifications, workflow events, audit logs.
- **Topic Design** – tenant‑prefixed topics (`tenant-{id}-events`), retention policies per data class.

### 3.4 Object Storage (Binary Assets, Backups, Data Lake)
- **Amazon S3 (Standard‑IA)** – stores document attachments, PDFs, images, exported reports, and raw CDC events.
- **Bucket Layout**:
  - `erp-data/<tenantId>/attachments/`
  - `erp-data/<tenantId>/reports/`
  - `erp-data/<tenantId>/lake/raw/`
  - `erp-data/<tenantId>/lake/analytics/`
- **Encryption** – SSE‑S3 with customer‑managed CMKs, bucket policies enforce tenant prefixes.
- **Versioning & Lifecycle** – Enabled; transition to Glacier after 90 days, delete after retention period.

---

## 4. Content Delivery Network (CDN)
- **Amazon CloudFront** – front‑ends (React/Next.js static assets), branding assets (logos, theme CSS), and exported report files.
- **Edge Caching** – custom cache‑behaviour per‑tenant with TTLs; signed URLs for private assets.
- **WAF Integration** – CloudFront WAF for DDoS mitigation, bot detection, and IP reputation.

---

## 5. Monitoring, Observability & Logging
| Area | Service | Details |
|------|---------|---------|
| **Metrics** | Amazon CloudWatch + Prometheus (via **Prometheus Operator** in EKS) | Expose custom metrics (`request_latency`, `queue_lag`, `db_connection_pool`) and scrape them with Prometheus. |
| **Tracing** | AWS X‑Ray (integrated with OpenTelemetry SDK) | End‑to‑end request tracing across services, latency heatmaps. |
| **Logs** | Amazon OpenSearch Service (Elasticsearch) + Fluent Bit | Structured JSON logs, tenant‑partitioned indices, Kibana dashboards for security and business log analysis. |
| **Alerting** | CloudWatch Alarms + Alertmanager (via Prometheus) | SLA breach alerts, high error rates, rate‑limit violations, backup failures. |
| **Dashboard** | Grafana (hosted on EKS) | Unified view for ops and tenant‑level health panels. |

---

## 6. Backup & Disaster Recovery
- **Database Backups** – Continuous PITR via Aurora snapshots to encrypted S3; daily full snapshots retained 30 days, weekly for 90 days.
- **Object Store Backup** – Cross‑region replication of S3 buckets to the standby region.
- **Kafka Backup** – MSK Connect to S3 for topic archiving (retain 30 days).
- **Redis Backup** – Daily AOF snapshot push to S3; point‑in‑time restore supported via AWS Lambda.
- **CI/CD Artifact Retention** – ECR image lifecycle policy retains last 30 images, older images pruned automatically.
- **Recovery Drill** – Quarterly automated fail‑over test: switch DNS to secondary region, spin up EKS in standby, restore latest snapshots.

---

## 7. CI/CD Pipeline
```
GitHub (or Azure DevOps) →
GitHub Actions / Jenkins →
  • Lint & Unit Tests (Go/Node/Python)
  • Build Docker images → push to ECR
  • Terraform Plan → Review (Pull Request)
  • Terraform Apply (auto‑merge on approval) → updates infra
  • Argo CD sync → deploy to EKS (dev → staging → prod)
  • Post‑Deploy Smoke Tests → Slack notifications
```
- **Branching Model** – GitFlow with `main`, `develop`, feature branches, release tags.
- **Security Scanning** – Trivy image scanning, Snyk dependency checks, secret detection.
- **Canary Deployments** – Service‑mesh (Istio) routing 5 % of traffic to new version, auto‑roll‑back on errors.
- **Rollback** – Argo CD can revert to previous manifest; database migrations use **Flyway** with versioned scripts and automatic rollback on failure.

---

## 8. Network & Security Zones
- **VPC Layout** – Private subnets for services, public subnets for Load Balancers (ALB/NLB). All traffic between services stays within VPC, encrypted via **AWS PrivateLink** and **mTLS**.
- **Security Groups** – Least‑privilege; each tier (frontend, API, data) has its own SG.
- **IAM Roles** – Pod‑level IAM (IRSA) grants least‑privilege access to S3, Secrets Manager, KMS.
- **Secrets Management** – AWS Secrets Manager & HashiCorp Vault for DB credentials, third‑party API keys.

---

## 9. Scalability & Performance
- **Horizontal Pod Autoscaler** based on CPU, memory, and custom Prometheus metrics (queue lag, request latency).
- **Database Sharding** – Citus distributes tables by `tenant_id` across worker nodes; can add workers on demand.
- **Redis Cluster** – Auto‑scales shards; read‑replica for read‑heavy workloads (KPI cache).
- **Kafka Partitioning** – Partition key = `tenant_id` to ensure ordering per tenant and balanced load.
- **CDN Edge Caching** – Reduces latency for static assets and exported reports.

---

## 10. Cost Optimization
- **Compute Savings** – Use **Spot Instances** for non‑critical batch jobs; **Savings Plans** for steady‑state EKS nodes.
- **Storage Tiering** – Move cold data to S3 Glacier Deep Archive after retention period.
- **Auto‑Scaling** – Scale down to zero for infrequently used services (e.g., report generation workers).
- **Monitoring** – Cost Explorer dashboards to track per‑tenant resource consumption.

---

*Prepared by the Chief Software Architect – June 2026*
