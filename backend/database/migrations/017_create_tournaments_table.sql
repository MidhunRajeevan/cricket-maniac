CREATE TYPE tournament_status AS ENUM (
  'draft', 'registration_open',
  'registration_closed', 'ongoing', 'completed'
);

CREATE TYPE tournament_format AS ENUM (
  'league', 'knockout', 'league_knockout'
);

CREATE TABLE tournaments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(200) NOT NULL,
  description TEXT,
  status tournament_status DEFAULT 'draft',
  format tournament_format DEFAULT 'knockout',
  venue VARCHAR(200),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  registration_deadline DATE,
  max_teams INTEGER DEFAULT 16,
  entry_fee INTEGER DEFAULT 0,
  prize_pool TEXT,
  banner_url VARCHAR(255),
  rules TEXT,
  created_by UUID REFERENCES members(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
