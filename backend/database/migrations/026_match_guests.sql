-- One-off match substitutes
-- Lightweight, per match only, no login needed
CREATE TABLE match_guests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(15),
  cricket_position cricket_position,
  team_id UUID REFERENCES teams(id),
  added_by UUID REFERENCES members(id),
  created_at TIMESTAMP DEFAULT NOW()
);
