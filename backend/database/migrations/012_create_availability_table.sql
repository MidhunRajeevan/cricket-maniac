CREATE TABLE match_availability (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  member_id UUID REFERENCES members(id) ON DELETE CASCADE,
  is_available BOOLEAN NOT NULL,
  reason TEXT,
  responded_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(match_id, member_id)
);
