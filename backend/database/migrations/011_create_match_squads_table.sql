CREATE TABLE match_squads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  member_id UUID REFERENCES members(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id),
  is_captain BOOLEAN DEFAULT FALSE,
  is_wicket_keeper BOOLEAN DEFAULT FALSE,
  batting_order INTEGER,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(match_id, member_id)
);
