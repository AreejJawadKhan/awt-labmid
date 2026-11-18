-- CUI Campus Resource Booking Service
-- Variant 0: Catalogue resource = Lab equipment (quantity), Booking resource = Loan

DROP TABLE IF EXISTS loans;
DROP TABLE IF EXISTS equipment;
DROP TABLE IF EXISTS users;
DROP TYPE IF EXISTS loan_status;
DROP TYPE IF EXISTS user_role;

CREATE TYPE user_role   AS ENUM ('student', 'staff', 'admin');
CREATE TYPE loan_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  role          user_role    NOT NULL DEFAULT 'student',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE equipment (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(150) NOT NULL,
  description   TEXT         NOT NULL DEFAULT '',
  category      VARCHAR(80)  NOT NULL DEFAULT 'General',
  total_qty     INTEGER      NOT NULL CHECK (total_qty >= 0),
  available_qty INTEGER      NOT NULL CHECK (available_qty >= 0),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  -- the capacity rule enforced at the database level as a last line of defence
  CONSTRAINT available_not_above_total CHECK (available_qty <= total_qty)
);

CREATE TABLE loans (
  id           SERIAL PRIMARY KEY,
  equipment_id INTEGER     NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
  user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quantity     INTEGER     NOT NULL CHECK (quantity > 0),
  due_date     DATE        NOT NULL,
  status       loan_status NOT NULL DEFAULT 'pending',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_loans_user      ON loans(user_id);
CREATE INDEX idx_loans_equipment ON loans(equipment_id);
CREATE INDEX idx_loans_status    ON loans(status);
