CREATE TABLE auctions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  season VARCHAR(20) NOT NULL DEFAULT '2024-25',
  status VARCHAR(20) DEFAULT 'pending',
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_by UUID REFERENCES members(id),
  created_at TIMESTAMP DEFAULT NOW()
);
