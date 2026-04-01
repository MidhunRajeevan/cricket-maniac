-- Auction fee configuration
-- Admin configures fees per auction
CREATE TABLE auction_fee_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auction_id UUID REFERENCES auctions(id) ON DELETE CASCADE UNIQUE,
  member_base_fee INTEGER DEFAULT 100,
  guest_base_fee INTEGER DEFAULT 200,
  enrollment_open BOOLEAN DEFAULT FALSE,
  enrollment_deadline TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Member discount overrides
-- Admin can give specific members a discount
CREATE TABLE auction_fee_discounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auction_id UUID REFERENCES auctions(id) ON DELETE CASCADE,
  member_id UUID REFERENCES members(id) ON DELETE CASCADE,
  discounted_fee INTEGER NOT NULL,
  reason TEXT,
  created_by UUID REFERENCES members(id),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(auction_id, member_id)
);
