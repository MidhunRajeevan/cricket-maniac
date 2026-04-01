CREATE TYPE due_status AS ENUM (
  'pending', 'paid', 'overdue', 'waived'
);

CREATE TABLE dues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID REFERENCES members(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  amount INTEGER NOT NULL,
  due_date DATE NOT NULL,
  status due_status DEFAULT 'pending',
  month VARCHAR(20),
  year INTEGER,
  waived_by UUID REFERENCES members(id),
  waived_reason TEXT,
  created_by UUID REFERENCES members(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_dues_member ON dues(member_id);
CREATE INDEX idx_dues_status ON dues(status);
