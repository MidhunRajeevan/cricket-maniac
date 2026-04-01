CREATE TYPE match_type AS ENUM (
  'internal',
  'internal_flexible',
  'tournament'
);

CREATE TYPE match_status AS ENUM (
  'scheduled',
  'in_progress',
  'completed',
  'cancelled'
);

CREATE TYPE match_format AS ENUM (
  'T5', 'T10', 'T20'
);

CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(200) NOT NULL,
  match_type match_type NOT NULL,
  status match_status DEFAULT 'scheduled',
  format match_format DEFAULT 'T10',
  venue VARCHAR(200),
  scheduled_at TIMESTAMP NOT NULL,
  team_a_id UUID REFERENCES teams(id),
  team_b_id UUID REFERENCES teams(id),
  toss_winner_id UUID REFERENCES teams(id),
  toss_decision VARCHAR(10),
  team_a_score INTEGER DEFAULT 0,
  team_b_score INTEGER DEFAULT 0,
  team_a_wickets INTEGER DEFAULT 0,
  team_b_wickets INTEGER DEFAULT 0,
  team_a_overs DECIMAL(4,1) DEFAULT 0,
  team_b_overs DECIMAL(4,1) DEFAULT 0,
  winner_team_id UUID REFERENCES teams(id),
  man_of_match_id UUID REFERENCES members(id),
  notes TEXT,
  created_by UUID REFERENCES members(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
