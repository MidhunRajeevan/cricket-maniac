CREATE TYPE registration_status AS ENUM (
  'pending', 'approved', 'rejected'
);

CREATE TABLE tournament_teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_id UUID REFERENCES tournaments(id) ON DELETE CASCADE,
  team_name VARCHAR(100) NOT NULL,
  captain_name VARCHAR(100) NOT NULL,
  captain_phone VARCHAR(15) NOT NULL,
  captain_email VARCHAR(150),
  city VARCHAR(100),
  player_count INTEGER DEFAULT 11,
  registration_status registration_status DEFAULT 'pending',
  payment_id UUID REFERENCES payments(id),
  fee_paid BOOLEAN DEFAULT FALSE,
  registered_at TIMESTAMP DEFAULT NOW(),
  approved_at TIMESTAMP,
  approved_by UUID REFERENCES members(id),
  is_internal_team BOOLEAN DEFAULT FALSE,
  internal_team_id UUID REFERENCES teams(id),
  UNIQUE(tournament_id, captain_phone)
);
