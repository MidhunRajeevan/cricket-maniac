CREATE TABLE auction_players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auction_id UUID REFERENCES auctions(id) ON DELETE CASCADE,
  member_id UUID REFERENCES members(id) ON DELETE CASCADE,
  base_price INTEGER DEFAULT 50,
  sold_price INTEGER,
  sold_to_team UUID REFERENCES teams(id),
  status VARCHAR(20) DEFAULT 'pending',
  bidding_order INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);
