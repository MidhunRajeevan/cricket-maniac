CREATE TABLE charity_contributions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cause_id UUID REFERENCES charity_causes(id) ON DELETE CASCADE,
  member_id UUID REFERENCES members(id),
  amount INTEGER NOT NULL,
  payment_id UUID REFERENCES payments(id),
  note TEXT,
  is_anonymous BOOLEAN DEFAULT FALSE,
  contributed_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_contributions_cause ON charity_contributions(cause_id);
CREATE INDEX idx_contributions_member ON charity_contributions(member_id);
