"""Accès à PostgreSQL (Supabase en production, Docker en local).

La connexion est lue dans la variable d'environnement DATABASE_URL, par exemple
postgresql://postgres.<ref>:<mot-de-passe>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require

En serverless (Vercel), on passe par le « transaction pooler » de Supabase (port 6543) :
les requêtes préparées n'y sont pas supportées, d'où prepare_threshold=None.
"""
import os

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


def _connecter():
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("Variable d'environnement DATABASE_URL manquante")
    return psycopg.connect(url, autocommit=True, prepare_threshold=None, row_factory=dict_row)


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


def lister(table, where="", params=()):
    return requete(f"SELECT {_colonnes(table)} FROM {table} {where} ORDER BY id", params)


def trouver(table, id_):
    lignes = requete(f"SELECT {_colonnes(table)} FROM {table} WHERE id = %s", (id_,))
    return lignes[0] if lignes else None


def enregistrer(table, donnees):
    """Comme save() de Spring Data : met à jour si l'id existe, sinon insère."""
    champs = {c: donnees[c] for c in TABLES[table] if c in donnees and c != "id"}
    colonnes = [TABLES[table][c] for c in champs]
    id_ = donnees.get("id")
    if id_ is not None and trouver(table, id_):
        affectations = ", ".join(f"{col} = %s" for col in colonnes)
        requete(f"UPDATE {table} SET {affectations} WHERE id = %s", (*champs.values(), id_))
        return trouver(table, id_)
    if colonnes:
        place = ", ".join(["%s"] * len(colonnes))
        ligne = requete(f"INSERT INTO {table} ({', '.join(colonnes)}) VALUES ({place}) RETURNING id",
                        tuple(champs.values()))
    else:
        ligne = requete(f"INSERT INTO {table} DEFAULT VALUES RETURNING id")
    return trouver(table, ligne[0]["id"])


def supprimer(table, id_):
    requete(f"DELETE FROM {table} WHERE id = %s", (id_,))
