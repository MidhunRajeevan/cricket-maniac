CREATE TYPE event_type AS ENUM (
  'annual_day', 'felicitation', 'fundraiser',
  'get_together', 'award_night', 'other'
);

CREATE TYPE event_status AS ENUM (
  'upcoming', 'ongoing', 'completed', 'cancelled'
);

CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(200) NOT NULL,
  description TEXT,
  event_type event_type DEFAULT 'other',
  status event_status DEFAULT 'upcoming',
  venue VARCHAR(200),
  scheduled_at TIMESTAMP NOT NULL,
  ends_at TIMESTAMP,
  is_paid BOOLEAN DEFAULT FALSE,
  ticket_price INTEGER DEFAULT 0,
  max_attendees INTEGER,
  banner_url VARCHAR(255),
  sponsors TEXT,
  created_by UUID REFERENCES members(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
