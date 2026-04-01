CREATE TYPE charity_status AS ENUM (
  'active', 'completed', 'cancelled'
);

CREATE TABLE charity_causes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(200) NOT NULL,
  description TEXT,
  status charity_status DEFAULT 'active',
  target_amount INTEGER,
  collected_amount INTEGER DEFAULT 0,
  beneficiary_name VARCHAR(200),
  beneficiary_details TEXT,
  banner_url VARCHAR(255),
  start_date DATE DEFAULT CURRENT_DATE,
  end_date DATE,
  created_by UUID REFERENCES members(id),
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
