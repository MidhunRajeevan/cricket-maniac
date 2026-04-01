CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL UNIQUE,
  short_name VARCHAR(10) NOT NULL UNIQUE,
  color VARCHAR(20),
  logo_url VARCHAR(255),
  owner_id UUID REFERENCES members(id) ON DELETE SET NULL,
  total_budget INTEGER DEFAULT 1000,
  remaining_budget INTEGER DEFAULT 1000,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO teams (name, short_name, color, total_budget, remaining_budget)
VALUES
  ('Team Alpha', 'ALPHA', '#FF6B6B', 1000, 1000),
  ('Team Beta', 'BETA', '#4ECDC4', 1000, 1000),
  ('Team Gamma', 'GAMMA', '#45B7D1', 1000, 1000);
