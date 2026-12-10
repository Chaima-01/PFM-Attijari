-- Charge les données nettoyées (clients_propres.csv, transactions_propres.csv)
-- dans des tables typées, avec clés primaires et clé étrangère.
--
-- Usage (depuis le dossier data-analysis, après avoir lancé nettoyage.py) :
--   docker cp clients_propres.csv           pfm-attijari-postgres-1:/tmp/
--   docker cp transactions_propres.csv      pfm-attijari-postgres-1:/tmp/
--   docker cp charger_propres_postgres.sql  pfm-attijari-postgres-1:/tmp/
--   docker exec pfm-attijari-postgres-1 psql -U postgres -d analyse_donnees -f /tmp/charger_propres_postgres.sql

DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS clients;

CREATE TABLE clients (
    client_id           VARCHAR(6) PRIMARY KEY,
    nom                 TEXT NOT NULL,
    prenom              TEXT NOT NULL,
    sexe                CHAR(1) CHECK (sexe IN ('F', 'M')),
    date_naissance      DATE,
    age                 SMALLINT CHECK (age BETWEEN 18 AND 100),
    ville               TEXT,
    email               TEXT,
    telephone           VARCHAR(12),
    date_inscription    DATE,
    revenu_mensuel      NUMERIC(12, 3) CHECK (revenu_mensuel BETWEEN 100 AND 100000),
    situation_familiale TEXT,
    nb_enfants          SMALLINT CHECK (nb_enfants BETWEEN 0 AND 10),
    type_compte         TEXT
);

CREATE TABLE transactions (
    transaction_id BIGINT PRIMARY KEY,
    client_id      VARCHAR(6) NOT NULL REFERENCES clients (client_id),
    date           DATE,
    merchant       TEXT,
    category       TEXT,
    amount         NUMERIC(12, 3) NOT NULL CHECK (amount <> 0),
    currency       CHAR(3) NOT NULL,
    payment_method TEXT,
    description    TEXT,
    devise_origine CHAR(3) NOT NULL
);

\copy clients FROM '/tmp/clients_propres.csv' WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')
\copy transactions FROM '/tmp/transactions_propres.csv' WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')

CREATE INDEX ON transactions (client_id);
CREATE INDEX ON transactions (date);

SELECT 'clients' AS table_name, COUNT(*) AS lignes FROM clients
UNION ALL
SELECT 'transactions', COUNT(*) FROM transactions;
