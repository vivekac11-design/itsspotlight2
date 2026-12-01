CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(40) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE permissions (
  id SERIAL PRIMARY KEY,
  code VARCHAR(80) UNIQUE NOT NULL,
  description TEXT
);

CREATE TABLE role_permissions (
  role_id INT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id INT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id INT NOT NULL REFERENCES roles(id),
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  phone VARCHAR(25),
  password_hash TEXT NOT NULL,
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  mfa_secret_encrypted TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(160) NOT NULL,
  gstin VARCHAR(20),
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (status IN ('PENDING_APPROVAL','APPROVED','REJECTED','DEACTIVATED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(160),
  billing_address TEXT,
  pincode VARCHAR(12),
  email_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  whatsapp_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku VARCHAR(60) UNIQUE NOT NULL,
  vendor_id UUID NOT NULL REFERENCES vendors(id),
  media_type VARCHAR(50) NOT NULL,
  name VARCHAR(180) NOT NULL,
  city VARCHAR(80) NOT NULL,
  area VARCHAR(120) NOT NULL,
  specs_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_quantity INT NOT NULL DEFAULT 1 CHECK (total_quantity >= 0),
  available_quantity INT NOT NULL DEFAULT 1 CHECK (available_quantity >= 0),
  reserved_quantity INT NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
  booked_quantity INT NOT NULL DEFAULT 0 CHECK (booked_quantity >= 0),
  unit_rate NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_rate >= 0),
  pricing_unit VARCHAR(20) NOT NULL DEFAULT 'week',
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (status IN ('AVAILABLE','RESERVED','BOOKED','UNDER_MAINTENANCE','UNAVAILABLE','PENDING_APPROVAL')),
  version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_inv_balance CHECK (available_quantity + reserved_quantity + booked_quantity <= total_quantity)
);
CREATE INDEX idx_inventory_discovery ON inventory (city, media_type, status, unit_rate);

CREATE TABLE inventory_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id UUID NOT NULL REFERENCES inventory(id) ON DELETE CASCADE,
  storage_key TEXT NOT NULL,
  media_role VARCHAR(30) NOT NULL CHECK (media_role IN ('PRIMARY_PHOTO','SITE_PHOTO','MOCKUP_TEMPLATE')),
  mockup_variant VARCHAR(40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id UUID NOT NULL REFERENCES inventory(id) ON DELETE CASCADE,
  slot_date DATE NOT NULL,
  slot_code VARCHAR(30) NOT NULL DEFAULT 'FULL_DAY',
  total_slots INT NOT NULL DEFAULT 1 CHECK (total_slots >= 0),
  available_slots INT NOT NULL DEFAULT 1 CHECK (available_slots >= 0),
  reserved_slots INT NOT NULL DEFAULT 0 CHECK (reserved_slots >= 0),
  booked_slots INT NOT NULL DEFAULT 0 CHECK (booked_slots >= 0),
  UNIQUE (inventory_id, slot_date, slot_code),
  CONSTRAINT chk_avail_balance CHECK (available_slots + reserved_slots + booked_slots <= total_slots)
);

CREATE TABLE creative_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id),
  inventory_id UUID NOT NULL REFERENCES inventory(id),
  selected_preview_id UUID,
  ai_screening_status VARCHAR(30) NOT NULL DEFAULT 'PENDING' CHECK (ai_screening_status IN ('PENDING','CLEAR','FLAGGED','UNCERTAIN')),
  ai_screening_notes JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN ('SUBMITTED','UNDER_REVIEW','CHANGES_REQUESTED','RESUBMITTED','APPROVED','REJECTED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE creative_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creative_upload_id UUID NOT NULL REFERENCES creative_uploads(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  storage_key TEXT NOT NULL,
  mime_type VARCHAR(60) NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  width_px INT,
  height_px INT,
  dpi INT,
  validation_report JSONB NOT NULL DEFAULT '{}'::jsonb,
  annotations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (creative_upload_id, version_number)
);

CREATE TABLE creative_previews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creative_upload_id UUID NOT NULL REFERENCES creative_uploads(id) ON DELETE CASCADE,
  creative_version_id UUID NOT NULL REFERENCES creative_versions(id) ON DELETE CASCADE,
  variant_code VARCHAR(40) NOT NULL,
  variant_label VARCHAR(80) NOT NULL,
  storage_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE creative_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creative_upload_id UUID NOT NULL REFERENCES creative_uploads(id) ON DELETE CASCADE,
  creative_version_id UUID NOT NULL REFERENCES creative_versions(id),
  admin_user_id UUID NOT NULL REFERENCES users(id),
  decision VARCHAR(30) NOT NULL CHECK (decision IN ('APPROVED','CHANGES_REQUESTED','REJECTED')),
  customer_feedback TEXT,
  internal_notes TEXT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_ref VARCHAR(40) UNIQUE NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers(id),
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  gst_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'RESERVED' CHECK (status IN ('RESERVED','CONFIRMED','CANCELLED','EXPIRED')),
  reserved_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE booking_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  inventory_id UUID NOT NULL REFERENCES inventory(id),
  creative_upload_id UUID REFERENCES creative_uploads(id),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_rate NUMERIC(12,2) NOT NULL CHECK (unit_rate >= 0)
);

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  provider VARCHAR(30) NOT NULL CHECK (provider IN ('RAZORPAY','STRIPE','INVOICE')),
  provider_order_id VARCHAR(120) UNIQUE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('UNPAID','PENDING','VERIFIED_PAID','FAILED','REFUNDED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  provider_event_id VARCHAR(120) UNIQUE NOT NULL,
  event_type VARCHAR(60) NOT NULL,
  signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
  raw_payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID UNIQUE NOT NULL REFERENCES bookings(id),
  campaign_name VARCHAR(160) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'AWAITING_READINESS' CHECK (status IN ('AWAITING_READINESS','SCHEDULED','LIVE','COMPLETED','CANCELLED')),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  idempotency_key VARCHAR(120) UNIQUE,
  channel VARCHAR(20) NOT NULL CHECK (channel IN ('IN_APP','EMAIL','WHATSAPP')),
  template_name VARCHAR(80),
  delivery_status VARCHAR(30) NOT NULL DEFAULT 'QUEUED' CHECK (delivery_status IN ('QUEUED','SENT','DELIVERED','FAILED')),
  provider_message_id VARCHAR(120),
  retry_count INT NOT NULL DEFAULT 0,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES users(id),
  slug VARCHAR(180) UNIQUE NOT NULL,
  title VARCHAR(200) NOT NULL,
  excerpt TEXT,
  body_markdown TEXT NOT NULL,
  cover_image_key TEXT,
  category VARCHAR(80),
  tags TEXT[] NOT NULL DEFAULT '{}',
  seo_title VARCHAR(160),
  seo_description VARCHAR(260),
  status VARCHAR(25) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','SCHEDULED','PUBLISHED','UNPUBLISHED')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_agent_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type VARCHAR(50) NOT NULL,
  target_type VARCHAR(40) NOT NULL,
  target_id UUID,
  explanation TEXT NOT NULL,
  proposed_changes JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(25) NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (status IN ('AUTO_EXECUTED','PENDING_APPROVAL','APPROVED','REJECTED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES users(id),
  actor_role VARCHAR(40) NOT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_id UUID,
  ip_address INET,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
