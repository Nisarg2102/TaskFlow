-- Only mounted in dedicated disposable clusters.
CREATE UNLOGGED TABLE chat_message (
 id uuid PRIMARY KEY DEFAULT uuidv7(),
 sender uuid NOT NULL, recipient uuid NOT NULL CHECK(sender <> recipient),
 retry uuid NOT NULL,
 body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 2000 AND body ~ '[^[:space:]]'),
 sent timestamptz(3) NOT NULL DEFAULT statement_timestamp(),
 expires timestamptz(3) NOT NULL DEFAULT statement_timestamp()+interval '24 hours',
 seen timestamptz(3),
 CHECK(expires=sent+interval '24 hours'),
 CHECK(seen IS NULL OR (seen>=sent AND seen<expires)),
 UNIQUE(sender,retry)
);
CREATE INDEX chat_pair ON chat_message(least(sender,recipient),greatest(sender,recipient),id DESC);
CREATE INDEX chat_out ON chat_message(sender,expires);
CREATE INDEX chat_in ON chat_message(recipient,expires);
CREATE INDEX chat_unread ON chat_message(recipient,expires) WHERE seen IS NULL;
CREATE INDEX chat_expiry ON chat_message(expires);
