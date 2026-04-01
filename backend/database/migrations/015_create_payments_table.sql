CREATE TYPE payment_type AS ENUM (
  'monthly_due',
  'tournament_fee',
  'event_ticket',
  'charity'
);

CREATE TYPE payment_status AS ENUM (
  'created',
  'pending',
  'paid',
  'failed',
  'refunded'
);

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID REFERENCES members(id),
  payment_type payment_type NOT NULL,
  amount INTEGER NOT NULL,
  currency VARCHAR(5) DEFAULT 'INR',
  status payment_status DEFAULT 'created',
  razorpay_order_id VARCHAR(100) UNIQUE,
  razorpay_payment_id VARCHAR(100),
  razorpay_signature VARCHAR(255),
  reference_id UUID,
  reference_type VARCHAR(50),
  description TEXT,
  paid_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_payments_member ON payments(member_id);
CREATE INDEX idx_payments_razorpay ON payments(razorpay_order_id);
