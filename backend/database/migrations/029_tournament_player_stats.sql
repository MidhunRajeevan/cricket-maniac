-- Individual player stats for tournament matches
-- Works for both internal members and external team players
CREATE TABLE tournament_players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_team_id UUID REFERENCES tournament_teams(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(15),
  cricket_position cricket_position,
  jersey_number INTEGER,
  is_captain BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE tournament_player_stats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  fixture_id UUID REFERENCES fixtures(id) ON DELETE CASCADE,
  tournament_player_id UUID REFERENCES tournament_players(id),
  team_id UUID REFERENCES tournament_teams(id),

  -- Batting
  runs_scored INTEGER DEFAULT 0,
  balls_faced INTEGER DEFAULT 0,
  fours INTEGER DEFAULT 0,
  sixes INTEGER DEFAULT 0,
  is_out BOOLEAN DEFAULT FALSE,
  dismissal_type VARCHAR(50),

  -- Bowling
  overs_bowled DECIMAL(4,1) DEFAULT 0,
  runs_conceded INTEGER DEFAULT 0,
  wickets_taken INTEGER DEFAULT 0,
  wides INTEGER DEFAULT 0,
  no_balls INTEGER DEFAULT 0,

  -- Fielding
  catches INTEGER DEFAULT 0,
  run_outs INTEGER DEFAULT 0,

  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(fixture_id, tournament_player_id)
);
