CREATE SCHEMA IF NOT EXISTS arjenoir;
CREATE TABLE IF NOT EXISTS arjenoir.picks (
    code varchar(12) PRIMARY KEY CHECK (code ~ '^[A-F0-9]{12}$'),
    opened timestamptz NOT NULL DEFAULT now(),
    channel text NOT NULL CHECK (channel IN ('quiz','catalog','dupe','manual','list','personal')),
    product varchar(45) NOT NULL,
    clicked boolean NOT NULL DEFAULT false,
    stage text NOT NULL DEFAULT 'new' CHECK (stage IN ('new','chat','confirmed','paid','cancelled')),
    total integer NOT NULL DEFAULT 0 CHECK (total BETWEEN 0 AND 10000000),
    touched timestamptz NOT NULL DEFAULT now(),
    CHECK ((stage='paid' AND total>0) OR (stage<>'paid' AND total=0))
);
CREATE INDEX IF NOT EXISTS picks_opened ON arjenoir.picks (opened DESC);
