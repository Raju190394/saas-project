# Validation Rules for the ERP

## 1. Mandatory Fields

| Module | Entity | Field | Purpose | Business Reason | Trigger | User Feedback |
|--------|--------|-------|---------|----------------|---------|----------------|
| Core Platform | Tenant | Tenant Name | Ensure each tenant can be uniquely identified. | Tenant onboarding and isolation. | On tenant creation form submit. | "Tenant Name is required. Please provide a name."
| CRM | Customer | Customer Code, Name | Identify customers uniquely and avoid missing records. | Sales & service processes rely on customer identification. | When saving a new customer. | "Customer Code and Name are required."
| Sales | Sales Order | Order Number, Customer, Order Date | Core order processing data. | Order processing, invoicing, reporting depend on these fields. | On order save. | "Please fill in Order Number, Customer, and Order Date."
| Purchase | Purchase Order | PO Number, Supplier, Order Date | Track procurement. | Procurement workflow and financials. | On PO save. | "PO Number, Supplier, and Order Date are mandatory."
| Inventory | Item | Item Code, Description, Unit of Measure | Proper inventory tracking. | Stock movements, valuation, reporting. | On item creation. | "Item Code, Description, and UoM must be provided."
| Manufacturing | Production Order | Production Order Number, Product, Planned Start/End | Schedule manufacturing. | Capacity planning, costing. | On production order creation. | "Production Order Number, Product, and dates are required."
| HRMS | Employee | Employee ID, Name, Date of Joining | Core HR identity. | Payroll, attendance, compliance. | On employee record save. | "Employee ID, Name, and Date of Joining are required."
| Accounting | Invoice | Invoice Number, Customer, Invoice Date, Total Amount | Financial legality. | Revenue recognition, tax filing. | On invoice creation. | "Invoice Number, Customer, Date, and Total Amount are required."

## 2. Unique Constraints (Business Perspective)

| Module | Entity | Unique Business Constraint | Purpose | Business Reason | Trigger | User Feedback |
|--------|--------|--------------------------|---------|----------------|---------|----------------|
| Core Platform | Tenant | Tenant Name must be globally unique. | Prevent duplicate tenant accounts. | SaaS isolation and billing. | When creating a new tenant. | "Tenant Name already exists. Choose another."
| CRM | Customer | Customer Code unique within a tenant. | Avoid duplicate customer records. | Sales reporting, credit limits. | On customer save. | "Customer Code already exists. Use a different code."
| Sales | Sales Order | Order Number unique per tenant. | Ensure each order can be referenced uniquely. | Auditing, traceability. | On order save. | "Order Number already used. Provide a new one."
| Purchase | Purchase Order | PO Number unique per tenant. | Same as sales. | Procurement tracking. | On PO save. | "PO Number already exists."
| Inventory | Item | Item Code unique per tenant. | Accurate stock tracking. | Inventory valuation. | On item save. | "Item Code already exists."
| Manufacturing | Production Order | Production Order Number unique per tenant. | Traceability of production runs. | Costing, reporting. | On production order creation. | "Production Order Number already exists."
| HRMS | Employee | Employee ID unique per tenant. | Payroll and compliance correctness. | Legal reporting. | On employee creation. | "Employee ID already exists."
| Accounting | Invoice | Invoice Number unique per tenant per fiscal year. | Prevent duplicate invoicing. | Tax compliance, cash flow. | On invoice creation. | "Invoice Number already used for this fiscal year."

## 3. Date Validations

| Module | Entity | Date Field | Validation | Purpose | Business Reason | Trigger | User Feedback |
|--------|--------|-----------|------------|---------|----------------|---------|----------------|
| Sales | Sales Order | Order Date | Must not be in the future. | Reflect actual order placement. | Prevent revenue leakage, forecast errors. | On order save. | "Order Date cannot be a future date."
| Purchase | Purchase Order | Expected Delivery Date | Must be after Order Date. | Realistic delivery schedule. | Supply chain planning. | On PO save. | "Expected Delivery Date must be after Order Date."
| Inventory | Stock Transfer | Transfer Date | Cannot be earlier than last transaction date for the item. | Preserve chronological integrity. | Accurate stock history. | On transfer save. | "Transfer Date cannot precede the last transaction date."
| Manufacturing | Production Order | Planned Start / End | End date must be after start date. | Valid production schedule. | Capacity planning, cost allocation. | On production order save. | "Planned End Date must be later than Planned Start Date."
| HRMS | Employee | Date of Birth | Must be at least 18 years before Date of Joining. | Legal employment age. | Labor law compliance. | On employee save. | "Employee must be at least 18 years old at joining."
| HRMS | Attendance | Attendance Date | Cannot be a future date. | Accurate time tracking. | Payroll correctness. | On attendance entry. | "Attendance Date cannot be in the future."
| Accounting | Fiscal Period | Period Start / End | End must be after start and within same fiscal year. | Correct financial reporting. | Tax filing, audits. | On period configuration. | "Fiscal Period End must be after Start and within the same year."

## 4. Quantity Validations

| Module | Entity | Quantity Field | Validation | Purpose | Business Reason | Trigger | User Feedback |
|--------|--------|----------------|------------|---------|----------------|---------|----------------|
| Sales | Sales Order Line | Ordered Quantity | Must be > 0 and <= Available Stock (if inventory check enabled). | Prevent overall‑selling and backorder issues. | Inventory accuracy, customer satisfaction. | On line item entry. | "Quantity must be positive and not exceed available stock."
| Purchase | PO Line | Ordered Quantity | Must be > 0. | Ensure meaningful purchase requests. | Procurement planning. | On PO line entry. | "Quantity must be greater than zero."
| Inventory | Stock Adjustment | Adjustment Quantity | Can be positive or negative but resulting stock level cannot be negative. | Prevent impossible stock levels. | Financial integrity, reporting. | On stock adjustment save. | "Resulting stock cannot be negative. Adjust quantity."
| Manufacturing | Production Order Line | Produced Quantity | Must be >= 0 and <= Planned Quantity. | Track production progress correctly. | Capacity utilization, costing. | On production progress update. | "Produced quantity cannot exceed planned quantity."
| HRMS | Leave Request | Leave Days | Must be > 0 and <= Available Leave Balance. | Enforce leave policies. | Workforce planning. | On leave request submission. | "Leave days exceed your remaining balance."

## 5. Financial Validations

| Module | Entity | Field | Validation | Purpose | Business Reason | Trigger | User Feedback |
|--------|--------|-------|------------|---------|----------------|---------|----------------|
| Accounting | Invoice | Total Amount | Must be > 0 and equal to sum of line amounts (incl. taxes, discounts). | Prevent zero‑value or mismatched invoices. | Revenue integrity, tax compliance. | On invoice save. | "Total amount must be positive and match line totals."
| Accounting | Payment | Payment Amount | Must be <= Outstanding Invoice Amount. | Avoid over‑payment. | Cash flow, reconciliation. | On payment entry. | "Payment exceeds outstanding invoice amount. Reduce amount."
| Accounting | Journal Entry | Debit = Credit total. | Ensure accounting equation balance. | Accurate financial statements. | On journal entry post. | "Debits and credits must balance."
| Sales | Discount | Discount % or Amount | Discount cannot exceed 100% or total line amount. | Prevent revenue loss. | Pricing policies. | On order line entry. | "Discount exceeds allowable limit."
| Purchase | Tax | Tax amount must be calculated based on applicable tax rate for supplier location. | Correct tax compliance. | Legal filing, GST. | On PO line save. | "Tax calculation mismatch. Review tax rate."

## 6. HR Validations

| Module | Entity | Field | Validation | Purpose | Business Reason | Trigger | User Feedback |
|--------|--------|-------|------------|---------|----------------|---------|----------------|
| HRMS | Employee | Bank Account Number | Must follow IFSC code format and be valid length. | Salary processing accuracy. | Banking compliance. | On employee banking details entry. | "Invalid bank account format. Please correct."
| HRMS | Attendance | Clock‑In/Out Times | Clock‑Out must be after Clock‑In; total worked hours cannot exceed 24 per day. | Accurate time tracking. | Overtime calculation, compliance. | On attendance record save. | "Clock‑Out must be later than Clock‑In and total hours ≤ 24."
| HRMS | Payroll | Salary Components | Gross Salary = Sum of earnings – deductions; must be > 0. | Ensure correct payroll. | Legal salary minimums. | On payroll run. | "Payroll calculation error: check earnings and deductions."
| HRMS | Employee | PAN / Aadhaar | Must be unique and follow format validation. | Tax deduction, statutory reporting. | Legal compliance. | On employee onboarding. | "Invalid or duplicate PAN/Aadhaar."

## 7. Manufacturing Validations

| Module | Entity | Field | Validation | Purpose | Business Reason | Trigger | User Feedback |
|--------|--------|-------|------------|---------|----------------|---------|----------------|
| Manufacturing | Bill of Materials (BoM) | Component Quantity | Must be > 0. | Correct material planning. | Production costing. | On BoM creation. | "Component quantity must be greater than zero."
| Manufacturing | Work Center | Capacity (hours per shift) | Must be > 0 and realistic (e.g., ≤ 24 hours). | Schedule feasibility. | Capacity planning. | On work center setup. | "Capacity must be a positive number not exceeding 24 hours per shift."
| Manufacturing | Production Order | Planned Start Date | Cannot be earlier than current date and must respect work‑center availability. | Realistic scheduling. | Lead time management. | On production order creation. | "Planned Start Date is invalid based on current schedule."
| Manufacturing | Quality Inspection | Pass/Fail Flag | Must be set; if Fail, reason mandatory. | Product compliance. | Rework and scrap management. | On inspection record save. | "Inspection result required; if failed, provide reason."

## 8. Approval Validations

| Module | Entity | Approval Step | Validation | Purpose | Business Reason | Trigger | User Feedback |
|--------|--------|---------------|------------|---------|----------------|---------|----------------|
| Sales | Sales Order | Manager Approval required if order total > $50,000 or customer credit limit exceeded. | Enforce financial control. | Risk management, credit exposure. | On order save when thresholds met. | "Order exceeds approval thresholds. Manager approval required."
| Purchase | Purchase Order | Finance Approval required if total > $100,000 or supplier is non‑preferred. | Spend control. | Budget adherence. | On PO save when conditions met. | "Purchase order exceeds amount limit. Finance approval needed."
| HRMS | Employee Leave | Supervisor Approval required for > 5 consecutive days or on critical project dates. | Maintain staffing levels. | Project continuity. | On leave request submission. | "Leave requires supervisor approval due to duration/impact."
| Manufacturing | Production Order | Production Planner Approval if planned quantity > 10,000 units or uses new resource. | Capacity and cost control. | Avoid bottlenecks. | On production order creation. | "Production order exceeds quantity threshold. Planner approval required."
| Accounting | Expense Claim | Finance Approval required if amount > $2,000 or category is capital expense. | Expense governance. | Budget compliance. | On claim submission. | "Expense claim exceeds limit; finance approval needed."
| Quality | Inspection Report | Quality Manager Approval required for any Fail result. | Ensure corrective action. | Product compliance. | On inspection result entry. | "Failed inspection needs quality manager approval."

---

*The above tables capture the essential validation rules from a business‑process perspective without exposing any technical implementation details.*
