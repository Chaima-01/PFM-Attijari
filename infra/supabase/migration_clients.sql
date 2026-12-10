-- Migration « connexion multi-clients » (à exécuter après schema.sql).
-- Idempotente : peut être relancée sans risque. import_clients.py l'exécute automatiquement.
--
-- Après cette migration :
--   • la table clients contient les comptes (identifiant C00001…, mot de passe haché) ;
--   • transactions, budgets, objectifs et profil_joueur ont une colonne client_id ;
--   • dans defis et badges, les lignes sans client_id sont des MODÈLES, copiés pour chaque
--     client à sa première connexion (l'API s'en charge).

CREATE TABLE IF NOT EXISTS clients (
    client_id           VARCHAR(10) PRIMARY KEY,
    nom                 VARCHAR(100),
    prenom              VARCHAR(100),
    sexe                VARCHAR(1),
    date_naissance      VARCHAR(10),
    ville               VARCHAR(100),
    email               VARCHAR(255),
    telephone           VARCHAR(30),
    date_inscription    VARCHAR(10),
    revenu_mensuel      DOUBLE PRECISION,
    situation_familiale VARCHAR(50),
    nb_enfants          INTEGER,
    type_compte         VARCHAR(50),
    mot_de_passe        VARCHAR(255)
);
CREATE INDEX IF NOT EXISTS clients_email_idx ON clients (LOWER(email));

-- Le compte de démonstration reprend les données déjà présentes dans la base.
INSERT INTO clients (client_id, nom, prenom, ville, email, telephone, date_inscription, type_compte)
VALUES ('C00000', 'Démo', 'Client', 'Tunis', 'client.demo@exemple.tn', '+216 •• ••• 418', '2021-01-01', 'Courant')
ON CONFLICT (client_id) DO NOTHING;

-- Rattachement de chaque donnée à un client (suppression en cascade avec le client).
ALTER TABLE transactions  ADD COLUMN IF NOT EXISTS client_id VARCHAR(10) REFERENCES clients(client_id) ON DELETE CASCADE;
ALTER TABLE budgets       ADD COLUMN IF NOT EXISTS client_id VARCHAR(10) REFERENCES clients(client_id) ON DELETE CASCADE;
ALTER TABLE objectifs     ADD COLUMN IF NOT EXISTS client_id VARCHAR(10) REFERENCES clients(client_id) ON DELETE CASCADE;
ALTER TABLE profil_joueur ADD COLUMN IF NOT EXISTS client_id VARCHAR(10) REFERENCES clients(client_id) ON DELETE CASCADE;
ALTER TABLE defis         ADD COLUMN IF NOT EXISTS client_id VARCHAR(10) REFERENCES clients(client_id) ON DELETE CASCADE;
ALTER TABLE badges        ADD COLUMN IF NOT EXISTS client_id VARCHAR(10) REFERENCES clients(client_id) ON DELETE CASCADE;

-- Les données de démonstration existantes appartiennent au client démo.
UPDATE transactions  SET client_id = 'C00000' WHERE client_id IS NULL;
UPDATE budgets       SET client_id = 'C00000' WHERE client_id IS NULL;
UPDATE objectifs     SET client_id = 'C00000' WHERE client_id IS NULL;
UPDATE profil_joueur SET client_id = 'C00000' WHERE client_id IS NULL;

-- Le client démo garde l'état actuel de ses défis et badges (copie des modèles).
INSERT INTO defis (titre, description, icone, type, points_recompense, statut, objectif_valeur, valeur_actuelle, date_echeance, client_id)
SELECT titre, description, icone, type, points_recompense, statut, objectif_valeur, valeur_actuelle, date_echeance, 'C00000'
FROM defis WHERE client_id IS NULL
  AND NOT EXISTS (SELECT 1 FROM defis WHERE client_id = 'C00000');

INSERT INTO badges (nom, description, icone, niveau, obtenu, date_obtention, points_requis, client_id)
SELECT nom, description, icone, niveau, obtenu, date_obtention, points_requis, 'C00000'
FROM badges WHERE client_id IS NULL
  AND NOT EXISTS (SELECT 1 FROM badges WHERE client_id = 'C00000');

CREATE INDEX IF NOT EXISTS transactions_client_idx  ON transactions  (client_id, date);
CREATE INDEX IF NOT EXISTS budgets_client_idx       ON budgets       (client_id, mois);
CREATE INDEX IF NOT EXISTS objectifs_client_idx     ON objectifs     (client_id);
CREATE INDEX IF NOT EXISTS profil_joueur_client_idx ON profil_joueur (client_id);
CREATE INDEX IF NOT EXISTS defis_client_idx         ON defis         (client_id);
CREATE INDEX IF NOT EXISTS badges_client_idx        ON badges        (client_id);

-- Comme les autres tables : invisible depuis l'API REST publique de Supabase
-- (les mots de passe hachés ne doivent jamais être lisibles avec la clé « anon »).
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
