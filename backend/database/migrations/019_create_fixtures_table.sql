CREATE TYPE fixture_status AS ENUM (
  'scheduled', 'in_progress', 'completed', 'cancelled'
);

CREATE TABLE fixtures (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_id UUID REFERENCES tournaments(id) ON DELETE CASCADE,
  round_number INTEGER NOT NULL,
  round_name VARCHAR(50),
  team_a_id UUID REFERENCES tournament_teams(id),
  team_b_id UUID REFERENCES tournament_teams(id),
  venue VARCHAR(200),
  scheduled_at TIMESTAMP,
  status fixture_status DEFAULT 'scheduled',
  team_a_score INTEGER,
  team_b_score INTEGER,
  team_a_wickets INTEGER,
  team_b_wickets INTEGER,
  winner_id UUID REFERENCES tournament_teams(id),
  created_at TIMESTAMP DEFAULT NOW()
);
