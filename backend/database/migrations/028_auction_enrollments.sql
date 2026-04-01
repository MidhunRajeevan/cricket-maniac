-- Add auction_enrollment to payment_type enum
ALTER TYPE payment_type ADD VALUE IF NOT EXISTS 'auction_enrollment';

-- Enrollment table
-- Tracks who enrolled for which auction
-- Works for both members and guest players
CREATE TABLE auction_enrollments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auction_id UUID REFERENCES auctions(id) ON DELETE CASCADE,

  -- One of these will be set, not both
  member_id UUID REFERENCES members(id),
  guest_player_id UUID REFERENCES guest_players(id),

  player_type VARCHAR(10) NOT NULL,
  -- 'member' or 'guest'

  enrollment_fee INTEGER NOT NULL,
  -- actual fee charged (after any discount)

  original_fee INTEGER NOT NULL,
  -- fee before discount

  discount_amount INTEGER DEFAULT 0,
  discount_reason TEXT,

  payment_id UUID REFERENCES payments(id),
  fee_paid BOOLEAN DEFAULT FALSE,

  -- Set when added to auction pool
  added_to_pool BOOLEAN DEFAULT FALSE,

  enrolled_at TIMESTAMP DEFAULT NOW(),

  UNIQUE(auction_id, member_id),
  UNIQUE(auction_id, guest_player_id)
);
CREATE INDEX idx_enrollments_auction ON auction_enrollments(auction_id);

-- Update auctions table
ALTER TABLE auctions
  ADD COLUMN enrollment_open BOOLEAN DEFAULT FALSE,
  ADD COLUMN enrollment_deadline TIMESTAMP;

-- Update auction_players table
-- Link back to enrollment and support guest players
ALTER TABLE auction_players
  ADD COLUMN enrollment_id UUID REFERENCES auction_enrollments(id),
  ADD COLUMN player_type VARCHAR(10) DEFAULT 'member',
  -- 'member', 'guest', 'owner'
  ADD COLUMN is_owner BOOLEAN DEFAULT FALSE,
  ADD COLUMN guest_player_id UUID REFERENCES guest_players(id);
