CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TYPE member_role AS ENUM
  ('member', 'owner', 'admin', 'external_team');

CREATE TYPE member_status AS ENUM
  ('pending', 'active', 'rejected', 'suspended');

CREATE TYPE cricket_position AS ENUM
  ('batter', 'bowler', 'all_rounder',
   'wicket_keeper', 'batting_all_rounder',
   'bowling_all_rounder');

CREATE TABLE members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE,
  phone VARCHAR(15) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  role member_role DEFAULT 'member',
  status member_status DEFAULT 'pending',
  address TEXT,
  photo_url VARCHAR(255),
  cricket_position cricket_position,
  batting_style VARCHAR(50),
  bowling_style VARCHAR(50),
  jersey_number INTEGER UNIQUE,
  date_of_birth DATE,
  emergency_contact VARCHAR(15),
  joined_at TIMESTAMP DEFAULT NOW(),
  approved_at TIMESTAMP,
  approved_by UUID REFERENCES members(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
