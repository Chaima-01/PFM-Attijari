"""Accès à PostgreSQL (Supabase en production, Docker en local), données séparées par client.

La connexion est lue dans la variable d'environnement DATABASE_URL, par exemple
postgresql://postgres.<ref>:<mot-de-passe>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require

En serverless (Vercel), on passe par le « transaction pooler » de Supabase (port 6543) :
les requêtes préparées n'y sont pas supportées, d'où prepare_threshold=None.
"""
import os
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

# Champ JSON (noms des entités Java, conservés pour le frontend) → colonne SQL
TABLES = {
    "transactions": {"id": "id", "merchant": "merchant", "category": "category", "amount": "amount",
                     "date": "date", "description": "description"},
    "budgets": {"id": "id", "category": "category", "plafond": "plafond", "mois": "mois"},
    "objectifs": {"id": "id", "nom": "nom", "montantCible": "montant_cible", "montantActuel": "montant_actuel",
                  "dateEcheance": "date_echeance", "icone": "icone"},
    "defis": {"id": "id", "titre": "titre", "description": "description", "icone": "icone", "type": "type",
              "pointsRecompense": "points_recompense", "statut": "statut", "objectifValeur": "objectif_valeur",
              "valeurActuelle": "valeur_actuelle", "dateEcheance": "date_echeance"},
    "badges": {"id": "id", "nom": "nom", "description": "description", "icone": "icone", "niveau": "niveau",
               "obtenu": "obtenu", "dateObtention": "date_obtention", "pointsRequis": "points_requis"},
    "profil_joueur": {"id": "id", "pointsTotal": "points_total", "niveau": "niveau", "streak": "streak",
                      "defisCompletes": "defis_completes", "badgesObtenus": "badges_obtenus"},
}

_connexion = None


MIGRATION = Path(__file__).with_name("migration_clients.sql")
MOT_DE_PASSE_DEMO = "Attijari2026"
_base_prete = False


def _preparer_base(conn):
    """Si la base n'a jamais reçu l'import des clients (infra/supabase/import_clients.py), applique
    la migration pour que l'application démarre quand même : le compte démo C00000 reçoit le mot
    de passe de démonstration et les inscriptions fonctionnent. Vérifié une fois par processus."""
    from server.auth import hacher_mot_de_passe
    with conn.cursor() as cur:
        cur.execute("SELECT to_regclass('public.clients') IS NOT NULL AS ok")
        if not cur.fetchone()["ok"]:
            with conn.transaction():
                cur.execute("SELECT pg_advisory_xact_lock(4242)")  # deux démarrages simultanés : un seul migre
                cur.execute(MIGRATION.read_text(encoding="utf-8"))
        cur.execute("SELECT 1 FROM clients WHERE client_id = 'C00000' AND mot_de_passe IS NULL")
        if cur.fetchone():
            cur.execute("UPDATE clients SET mot_de_passe = %s WHERE client_id = 'C00000' AND mot_de_passe IS NULL",
                        (hacher_mot_de_passe(MOT_DE_PASSE_DEMO),))


def _connecter():
    global _base_prete
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("Variable d'environnement DATABASE_URL manquante")
    conn = psycopg.connect(url, autocommit=True, prepare_threshold=None, row_factory=dict_row)
    if not _base_prete:
        _preparer_base(conn)
        _base_prete = True
    return conn


def requete(sql, params=()):
    """Exécute une requête et renvoie les lignes (liste de dict). Reconnecte une fois si besoin."""
    global _connexion
    for tentative in range(2):
        try:
            if _connexion is None or _connexion.closed:
                _connexion = _connecter()
            with _connexion.cursor() as cur:
                cur.execute(sql, params)
                return cur.fetchall() if cur.description else []
        except psycopg.OperationalError:
            _connexion = None          # connexion coupée (fonction serverless réveillée) : on réessaie
            if tentative:
                raise


def _colonnes(table):
    return ", ".join(f'{col} AS "{champ}"' for champ, col in TABLES[table].items())


# Chaque ligne appartient à un client (colonne client_id) : toutes les fonctions ci-dessous
# filtrent sur le client connecté, un client ne voit ni ne modifie jamais les données d'un autre.

def lister(table, client, where="", params=()):
    condition = f"WHERE client_id = %s{' AND ' + where if where else ''}"
    return requete(f"SELECT {_colonnes(table)} FROM {table} {condition} ORDER BY id", (client, *params))


def trouver(table, id_, client):
    lignes = requete(f"SELECT {_colonnes(table)} FROM {table} WHERE id = %s AND client_id = %s", (id_, client))
    return lignes[0] if lignes else None


def enregistrer(table, donnees, client):
    """Comme save() de Spring Data : met à jour si l'id existe (pour ce client), sinon insère."""
    champs = {c: donnees[c] for c in TABLES[table] if c in donnees and c != "id"}
    colonnes = [TABLES[table][c] for c in champs]
    id_ = donnees.get("id")
    if id_ is not None and trouver(table, id_, client):
        if colonnes:
            affectations = ", ".join(f"{col} = %s" for col in colonnes)
            requete(f"UPDATE {table} SET {affectations} WHERE id = %s AND client_id = %s",
                    (*champs.values(), id_, client))
        return trouver(table, id_, client)
    place = ", ".join(["%s"] * (len(colonnes) + 1))
    ligne = requete(f"INSERT INTO {table} ({', '.join([*colonnes, 'client_id'])}) VALUES ({place}) RETURNING id",
                    (*champs.values(), client))
    return trouver(table, ligne[0]["id"], client)


def supprimer(table, id_, client):
    requete(f"DELETE FROM {table} WHERE id = %s AND client_id = %s", (id_, client))


# ── Clients ──

CLIENT = {"clientId": "client_id", "nom": "nom", "prenom": "prenom", "sexe": "sexe", "ville": "ville",
          "email": "email", "telephone": "telephone", "dateNaissance": "date_naissance",
          "dateInscription": "date_inscription", "revenuMensuel": "revenu_mensuel",
          "situationFamiliale": "situation_familiale", "nbEnfants": "nb_enfants", "typeCompte": "type_compte"}
_COLONNES_CLIENT = ", ".join(f'{col} AS "{champ}"' for champ, col in CLIENT.items())


def client_par_id(client_id):
    lignes = requete(f"SELECT {_COLONNES_CLIENT} FROM clients WHERE client_id = %s", (client_id,))
    return lignes[0] if lignes else None


def comptes_par_identifiant(identifiant):
    """Comptes correspondant à un identifiant client (C00001) ou à un e-mail, avec le mot de passe haché."""
    return requete(f'SELECT {_COLONNES_CLIENT}, mot_de_passe AS "motDePasse" FROM clients '
                   "WHERE UPPER(client_id) = UPPER(%s) OR LOWER(email) = LOWER(%s)", (identifiant, identifiant))


def creer_client(infos, mot_de_passe_hache):
    """Crée un compte avec le prochain identifiant libre à partir de C20001 (les clients du dataset vont
    jusqu'à C10058 : une inscription faite avant l'import ne prend jamais l'identifiant d'un client importé)."""
    for _ in range(5):  # deux inscriptions simultanées peuvent viser le même numéro : on réessaie
        ligne = requete("""
            INSERT INTO clients (client_id, prenom, nom, email, telephone, ville, date_inscription,
                                 type_compte, mot_de_passe)
            SELECT 'C' || LPAD((GREATEST(COALESCE(MAX(SUBSTRING(client_id FROM 2)::INT), 0), 20000) + 1)::TEXT, 5, '0'),
                   %s, %s, %s, %s, %s, TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD'), 'Courant', %s
            FROM clients WHERE client_id ~ '^C[0-9]+$'
            ON CONFLICT (client_id) DO NOTHING
            RETURNING client_id""",
            (infos["prenom"], infos["nom"], infos["email"], infos.get("telephone"), infos.get("ville"),
             mot_de_passe_hache))
        if ligne:
            return client_par_id(ligne[0]["client_id"])
    raise RuntimeError("Impossible d'attribuer un identifiant client")


def preparer_gamification(client):
    """À la première visite d'un client (pas encore de profil joueur) : copie des défis et badges
    modèles, puis profil vierge. Ensuite le client gère ses défis lui-même (ajout, suppression)."""
    requete("""INSERT INTO defis (titre, description, icone, type, points_recompense, statut,
                                  objectif_valeur, valeur_actuelle, date_echeance, client_id)
               SELECT titre, description, icone, type, points_recompense, 'EN_COURS', objectif_valeur, 0,
                      date_echeance, %s
               FROM defis WHERE client_id IS NULL
                 AND NOT EXISTS (SELECT 1 FROM profil_joueur WHERE client_id = %s)""", (client, client))
    requete("""INSERT INTO badges (nom, description, icone, niveau, obtenu, date_obtention, points_requis, client_id)
               SELECT nom, description, icone, niveau, FALSE, NULL, points_requis, %s
               FROM badges WHERE client_id IS NULL
                 AND NOT EXISTS (SELECT 1 FROM profil_joueur WHERE client_id = %s)""", (client, client))
    requete("""INSERT INTO profil_joueur (points_total, niveau, streak, defis_completes, badges_obtenus, client_id)
               SELECT 0, 'BRONZE', 0, 0, 0, %s
               WHERE NOT EXISTS (SELECT 1 FROM profil_joueur WHERE client_id = %s)""", (client, client))
