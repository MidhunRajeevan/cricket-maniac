-- Guest players table (auction guests)
-- One record per person, reused across seasons
CREATE TABLE guest_players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) UNIQUE NOT NULL,
  photo_url VARCHAR(255),
  cricket_position cricket_position,
  batting_style VARCHAR(50),
  bowling_style VARCHAR(50),
  status VARCHAR(20) DEFAULT 'pending',
  -- pending, active, rejected
  approved_by UUID REFERENCES members(id),
  approved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_guest_players_phone ON guest_players(phone);
