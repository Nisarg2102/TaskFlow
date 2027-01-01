-- Independent monitor only. Claim before sending a non-idempotent provider request.
CREATE TABLE recoveries (
 service TEXT NOT NULL REFERENCES services(name),
 outage INTEGER NOT NULL,
 slot INTEGER NOT NULL,
 outcome TEXT NOT NULL,
 verified INTEGER,
 PRIMARY KEY(service,outage)
);
CREATE INDEX recoveries_slot ON recoveries(slot);
