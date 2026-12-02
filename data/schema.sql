-- Reference schema for PostgreSQL 15+. Money in minor units (bigint).

CREATE TYPE account_type   AS ENUM ('asset', 'liability', 'equity', 'income', 'expense');
CREATE TYPE entry_side     AS ENUM ('debit', 'credit');
CREATE TYPE tx_status      AS ENUM ('pending', 'posted', 'voided');
CREATE TYPE hold_status    AS ENUM ('active', 'captured', 'released', 'expired');

CREATE TABLE ledger_accounts (
  id              uuid PRIMARY KEY,
  code            text NOT NULL UNIQUE,
  type            account_type NOT NULL,
  normal_balance  entry_side NOT NULL,
  currency        char(3) NOT NULL,
  customer_id     uuid,                       -- NULL for system accounts
  is_system       boolean NOT NULL DEFAULT false,
  allow_negative  boolean NOT NULL DEFAULT false,
  frozen          boolean NOT NULL DEFAULT false,
  posted_balance  bigint NOT NULL DEFAULT 0,  -- customer accounts only: cache of SUM(entries); system accounts are summed by a job
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE transactions (
  id               uuid PRIMARY KEY,
  idempotency_key  text NOT NULL UNIQUE,
  kind             text NOT NULL,             -- transfer, fee, interest, reversal, adjustment…
  status           tx_status NOT NULL,
  booked_at        timestamptz NOT NULL DEFAULT now(),
  value_date       date NOT NULL,
  reverses_id      uuid REFERENCES transactions(id),
  metadata         jsonb NOT NULL DEFAULT '{}'
);

CREATE TABLE entries (
  id              bigserial PRIMARY KEY,
  transaction_id  uuid NOT NULL REFERENCES transactions(id),
  account_id      uuid NOT NULL REFERENCES ledger_accounts(id),
  side            entry_side NOT NULL,
  amount          bigint NOT NULL CHECK (amount > 0),
  currency        char(3) NOT NULL
);
CREATE INDEX entries_account_idx ON entries (account_id, id);

-- Balanced per currency, checked at commit time.
CREATE FUNCTION check_balanced() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM entries WHERE transaction_id = NEW.transaction_id
    GROUP BY currency
    HAVING SUM(CASE side WHEN 'debit' THEN amount ELSE -amount END) <> 0
  ) THEN
    RAISE EXCEPTION 'transaction % is not balanced', NEW.transaction_id;
  END IF;
  RETURN NULL;
END $$;

CREATE CONSTRAINT TRIGGER entries_balanced
  AFTER INSERT ON entries DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION check_balanced();

CREATE TABLE holds (
  id          uuid PRIMARY KEY,
  account_id  uuid NOT NULL REFERENCES ledger_accounts(id),
  amount      bigint NOT NULL CHECK (amount > 0),
  status      hold_status NOT NULL DEFAULT 'active',
  reference   text NOT NULL,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX holds_active_idx ON holds (account_id) WHERE status = 'active';

CREATE TABLE idempotency_keys (
  scope         text NOT NULL,
  key           text NOT NULL,
  request_hash  text NOT NULL,
  status        text NOT NULL,           -- processing | done
  response      jsonb,
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (scope, key)
);

CREATE TABLE outbox_events (
  id            uuid PRIMARY KEY,
  type          text NOT NULL,
  payload       jsonb NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  published_at  timestamptz
);
CREATE INDEX outbox_pending_idx ON outbox_events (created_at) WHERE published_at IS NULL;

CREATE TABLE audit_log (
  id       bigserial PRIMARY KEY,
  actor    text NOT NULL,
  action   text NOT NULL,
  target   text NOT NULL,
  reason   text,
  details  jsonb NOT NULL DEFAULT '{}',
  at       timestamptz NOT NULL DEFAULT now()
);

-- The application role can add history, never rewrite it.
-- GRANT SELECT, INSERT ON entries, transactions, audit_log TO app_rw;
-- REVOKE UPDATE, DELETE ON entries, audit_log FROM app_rw;
