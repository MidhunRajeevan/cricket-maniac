CREATE TYPE rsvp_status AS ENUM (
  'going', 'not_going', 'maybe'
);

CREATE TABLE event_rsvp (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  member_id UUID REFERENCES members(id) ON DELETE CASCADE,
  status rsvp_status DEFAULT 'going',
  ticket_payment_id UUID REFERENCES payments(id),
  ticket_paid BOOLEAN DEFAULT FALSE,
  qr_code VARCHAR(255),
  checked_in BOOLEAN DEFAULT FALSE,
  checked_in_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(event_id, member_id)
);
