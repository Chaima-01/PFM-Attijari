"""Importe les clients et leurs opérations du dataset (data-analysis/) dans PostgreSQL.

Utilisation (depuis la racine du dépôt) :
    DATABASE_URL="postgresql://..." python infra/supabase/import_clients.py

Étapes :
  1. crée les tables si besoin (schema.sql), puis applique server/migration_clients.sql ;
  2. importe clients_propres.csv (mise à jour si le client existe déjà) ;
  3. remplace les opérations importées par celles de transactions_propres.csv ;
  4. donne le mot de passe de démonstration aux comptes qui n'en ont pas encore.

Le script peut être relancé : il ne crée pas de doublons et ne touche pas aux budgets,
objectifs ou défis que les clients ont créés dans l'application.
"""
import argparse
import csv
import os
import sys
import time
from pathlib import Path

import psycopg

RACINE = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RACINE))
from server.auth import hacher_mot_de_passe  # noqa: E402

ICI = Path(__file__).resolve().parent
MOT_DE_PASSE_DEMO = "Attijari2026"


def lire_csv(chemin):
    with open(chemin, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def vide(valeur):
    return valeur is None or valeur.strip() == ""


def nombre(valeur, entier=False):
    if vide(valeur):
        return None
    n = float(valeur)
    return int(n) if entier else n


def lignes_clients(fichier):
    for c in lire_csv(fichier):
        yield (c["client_id"], c["nom"] or None, c["prenom"] or None, c["sexe"] or None,
               c["date_naissance"] or None, c["ville"] or None, c["email"] or None,
               c["telephone"] or None, c["date_inscription"] or None, nombre(c["revenu_mensuel"]),
               c["situation_familiale"] or None, nombre(c["nb_enfants"], entier=True),
               c["type_compte"] or None)


def lignes_transactions(fichier, ignorees):
    for t in lire_csv(fichier):
        if vide(t["date"]) or vide(t["amount"]):
            ignorees["sans date ou montant"] += 1
            continue
        yield (t["merchant"] or "Opération", t["category"] or "Autres", float(t["amount"]),
               t["date"], t["description"] or "", t["client_id"])


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--database-url", default=os.environ.get("DATABASE_URL"),
                   help="connexion PostgreSQL (par défaut : variable DATABASE_URL)")
    p.add_argument("--donnees", default=str(RACINE / "data-analysis"),
                   help="dossier contenant clients_propres.csv et transactions_propres.csv")
    p.add_argument("--mot-de-passe", default=MOT_DE_PASSE_DEMO,
                   help=f"mot de passe donné aux comptes importés (défaut : {MOT_DE_PASSE_DEMO})")
    args = p.parse_args()
    if not args.database_url:
        sys.exit("Définir DATABASE_URL (ou --database-url).")

    donnees = Path(args.donnees)
    debut = time.time()
    with psycopg.connect(args.database_url, prepare_threshold=None) as conn, conn.cursor() as cur:
        cur.execute("SELECT to_regclass('public.transactions') IS NOT NULL")
        if not cur.fetchone()[0]:
            print("Tables absentes : exécution de schema.sql")
            cur.execute((ICI / "schema.sql").read_text(encoding="utf-8"))
        print("Migration clients…")
        cur.execute((RACINE / "server" / "migration_clients.sql").read_text(encoding="utf-8"))

        print("Import des clients…")
        cur.execute("CREATE TEMP TABLE clients_csv (LIKE clients INCLUDING DEFAULTS) ON COMMIT DROP")
        colonnes = ("client_id, nom, prenom, sexe, date_naissance, ville, email, telephone, date_inscription, "
                    "revenu_mensuel, situation_familiale, nb_enfants, type_compte")
        with cur.copy(f"COPY clients_csv ({colonnes}) FROM STDIN") as copie:
            for ligne in lignes_clients(donnees / "clients_propres.csv"):
                copie.write_row(ligne)
        maj = ", ".join(f"{c} = EXCLUDED.{c}" for c in colonnes.split(", ")[1:])
        cur.execute(f"INSERT INTO clients ({colonnes}) SELECT {colonnes} FROM clients_csv "
                    f"ON CONFLICT (client_id) DO UPDATE SET {maj}")
        nb_clients = cur.rowcount

        print("Import des opérations…")
        ignorees = {"sans date ou montant": 0}
        cur.execute("DELETE FROM transactions WHERE client_id IN (SELECT client_id FROM clients_csv)")
        with cur.copy("COPY transactions (merchant, category, amount, date, description, client_id) FROM STDIN") as copie:
            nb_tx = 0
            for ligne in lignes_transactions(donnees / "transactions_propres.csv", ignorees):
                copie.write_row(ligne)
                nb_tx += 1

        print("Mots de passe de démonstration…")
        cur.execute("UPDATE clients SET mot_de_passe = %s WHERE mot_de_passe IS NULL",
                    (hacher_mot_de_passe(args.mot_de_passe),))
        nb_mdp = cur.rowcount
        conn.commit()

    print(f"\nTerminé en {time.time() - debut:.0f} s : {nb_clients} clients, {nb_tx} opérations importées "
          f"({ignorees['sans date ou montant']} lignes ignorées), {nb_mdp} mot(s) de passe définis.")
    print(f"Connexion : identifiant client (ex. C00001) ou e-mail, mot de passe « {args.mot_de_passe} ».")


if __name__ == "__main__":
    main()
