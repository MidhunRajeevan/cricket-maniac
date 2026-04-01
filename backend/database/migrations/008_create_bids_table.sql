CREATE TABLE bids (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auction_id UUID REFERENCES auctions(id) ON DELETE CASCADE,
  auction_player_id UUID REFERENCES auction_players(id),
  team_id UUID REFERENCES teams(id),
  bidder_id UUID REFERENCES members(id),
  amount INTEGER NOT NULL,
  is_winning BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_bids_auction_player ON bids(auction_player_id);
