CREATE TABLE services (
 name TEXT PRIMARY KEY, nonce TEXT, slot INTEGER NOT NULL DEFAULT 0,
 state TEXT NOT NULL DEFAULT 'UNKNOWN', failures INTEGER NOT NULL DEFAULT 0,
 last_ok INTEGER, last_failed INTEGER, elapsed INTEGER, outage INTEGER,
 last_down_alert INTEGER, last_recovery_alert INTEGER
);
INSERT INTO services(name) VALUES ('API'),('Worker'),('Monitor');
CREATE TABLE history (
 service TEXT NOT NULL REFERENCES services(name), slot INTEGER NOT NULL,
 ok INTEGER NOT NULL, endpoint TEXT NOT NULL, detail TEXT NOT NULL, elapsed INTEGER NOT NULL,
 PRIMARY KEY(service,slot)
);
CREATE INDEX history_expiry ON history(slot);
CREATE TABLE alerts (
 service TEXT NOT NULL, slot INTEGER NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0, lease TEXT, next_try INTEGER NOT NULL DEFAULT 0,
 first_try INTEGER, sent INTEGER, error TEXT,
 PRIMARY KEY(service,slot)
);
CREATE INDEX alerts_due ON alerts(sent,next_try);
CREATE INDEX alerts_expiry ON alerts(slot);
