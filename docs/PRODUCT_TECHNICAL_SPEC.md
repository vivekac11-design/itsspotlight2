# ITSSPOTLIGHT — Product, UX & Technical Specification (Final v2.0)

## 1. Summary & Locked Business Rules
- **Inventory-Locked Creative Commerce:** Only approved images/frames from the fixed inventory may be used in the Upload & Live Preview flow.
- **Currency & Fulfillment:** 100% Digital / DOOH in **INR (₹)** + 18% GST. **No physical shipping** (all shipping forms, fees, and logistics APIs removed).
- **Mandatory Phone OTP:** Required prior to content upload/preview attachment and prior to checkout.
- **Admin Governance (24–48h SLA):** Admin moderation is strictly backend-only (absent from static previews) with JWT/OAuth2 + MFA.
- **Post-Approval Stock Deduction:** `stock_qty` decrements atomically **only after Admin Approval** (not at payment).
- **Auto-Refund on Rejection:** Admin rejection with mandatory `{ADMIN_COMMENT}` automatically triggers a full INR refund via the payment gateway and notifies the customer via **WhatsApp Business API + Email**.
- **CMS / ERP Interoperability:** Native connector for **SpotX (https://spotx.in/)** via a CMS/ERP-agnostic `CmsErpAdapter` interface (`syncInventoryIn`, `pushApprovedCreative`, `updateStockOrSlot`, `ingestProofOfPlay`).

## 2. User Roles & Permissions
| Role | Auth | Allowed Actions |
| :--- | :--- | :--- |
| Guest Visitor | Anonymous | Browse Home, Inventory, Item Detail; initiate OTP |
| OTP-Verified Customer | Phone OTP | Upload & Live Preview (inventory-only), Add to Cart, Checkout (INR), Track Order |
| Registered Customer | Phone OTP / Password | All customer actions + order history & saved previews |
| Admin / Moderator | Backend JWT + MFA | Review queue, Approve (deducts stock + pushes to SpotX/CMS), Reject (auto-refund), Audit logs |
| Super Admin | Backend JWT + MFA | All Admin actions + Excel/CSV inventory import, RBAC, CMS/webhook config |

## 3. Core Flows
1. **Customer Flow:** Browse Inventory -> Phone OTP Gate -> Upload & Live Preview (inline frame selector, inventory-only image picker, scale/position, crop & print safe area) -> Buy Now / Cart -> Checkout (INR + GST, mandatory OTP, no shipping) -> Payment -> `PENDING_ADMIN_APPROVAL` (24–48h) -> Admin Decision -> WhatsApp + Email Notification.
2. **Admin Flow:** Authenticated Backend Login (MFA) -> Review Queue -> Inspect Preview & Safe Area -> Approve (atomic stock decrement + push to `spotx.in`/CMS) OR Reject (mandatory comment + automatic full refund) -> Audit Log + Notifications.

## 4. Inventory Excel / CSV Schema
Columns: `sku`, `item_type`, `title`, `image_id`, `image_url`, `frame_material`, `price_amount`, `currency` (`INR`), `stock_qty`, `aspect_ratio`, `width_px`, `height_px`, `safe_margin_pct`, `bleed_mm`, `tags`, `allowed_licenses`, `is_active`.

## 5. API Endpoints
- `POST /api/v1/admin/auth/login` (Admin JWT + MFA)
- `POST /api/v1/auth/otp/send` & `/verify` (Rate-limited Phone OTP)
- `GET /api/v1/inventory` (Public catalog)
- `POST /api/v1/previews` (OTP-gated; validates `{IMAGE_ID}` exists in active inventory)
- `POST /api/v1/orders` (OTP-gated INR checkout; no shipping)
- `POST /api/v1/webhooks/payment` (HMAC-verified; sets `PENDING_ADMIN_APPROVAL`)
- `POST /api/v1/admin/orders/{ORDER_ID}/decision` (Admin JWT + MFA; Approve deducts stock & pushes to CMS; Reject triggers full refund)
- `POST /api/v1/admin/inventory/import` (Super Admin Excel/CSV import)
- `POST /api/v1/integrations/cms/sync` (SpotX / external CMS/ERP sync)
