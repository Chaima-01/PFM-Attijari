-- Charge clients_bruts.csv et transactions_brutes.csv dans la base analyse_donnees.
-- Toutes les colonnes sont en TEXT pour garder les données sales telles quelles.
-- Les cellules vides du CSV deviennent NULL.
--
-- Usage (depuis le dossier data-analysis) :
--   docker cp clients_bruts.csv       pfm-attijari-postgres-1:/tmp/
--   docker cp transactions_brutes.csv pfm-attijari-postgres-1:/tmp/
--   docker cp charger_postgres.sql    pfm-attijari-postgres-1:/tmp/
--   docker exec pfm-attijari-postgres-1 psql -U postgres -d analyse_donnees -f /tmp/charger_postgres.sql

DROP TABLE IF EXISTS transactions_brutes;
DROP TABLE IF EXISTS clients_bruts;

CREATE TABLE clients_bruts (
    ligne               SERIAL PRIMARY KEY,   -- numéro de ligne, pour repérer les doublons
    client_id           TEXT,
    nom                 TEXT,
    prenom              TEXT,
    sexe                TEXT,
    date_naissance      TEXT,
    age                 TEXT,
    ville               TEXT,
    email               TEXT,
    telephone           TEXT,
    date_inscription    TEXT,
    revenu_mensuel      TEXT,
    situation_familiale TEXT,
    nb_enfants          TEXT,
    type_compte         TEXT
);

CREATE TABLE transactions_brutes (
    ligne          SERIAL PRIMARY KEY,
    transaction_id TEXT,
    client_id      TEXT,
    date           TEXT,
    merchant       TEXT,
    category       TEXT,
    amount         TEXT,
    currency       TEXT,
    payment_method TEXT,
    description    TEXT
);

\copy clients_bruts (client_id, nom, prenom, sexe, date_naissance, age, ville, email, telephone, date_inscription, revenu_mensuel, situation_familiale, nb_enfants, type_compte) FROM '/tmp/clients_bruts.csv' WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')

\copy transactions_brutes (transaction_id, client_id, date, merchant, category, amount, currency, payment_method, description) FROM '/tmp/transactions_brutes.csv' WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')

SELECT 'clients_bruts' AS table_name, COUNT(*) AS lignes FROM clients_bruts
UNION ALL
SELECT 'transactions_brutes', COUNT(*) FROM transactions_brutes;
