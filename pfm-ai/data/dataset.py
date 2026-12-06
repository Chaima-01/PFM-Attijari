import pandas as pd
import random
from datetime import datetime, timedelta

TRANSACTIONS_DATA = [
    # Alimentation
    ("MONOPRIX LAC TUNIS", "Alimentation"),
    ("GEANT CASINO TUNIS", "Alimentation"),
    ("CARREFOUR MARKET", "Alimentation"),
    ("MAGASIN GENERAL", "Alimentation"),
    ("BOUCHERIE CENTRALE", "Alimentation"),
    ("PATISSERIE TUNIS", "Alimentation"),
    ("SUPERMARCHE TUNIS", "Alimentation"),
    ("ACHAT CB MONOPRIX", "Alimentation"),
    ("COURSES ALIMENTAIRES", "Alimentation"),
    ("EPICERIE CENTRALE", "Alimentation"),
    ("FRUITS ET LEGUMES", "Alimentation"),
    ("BOULANGERIE TUNIS", "Alimentation"),

    # Transport
    ("BOLT TUNIS", "Transport"),
    ("TAXI TUNIS", "Transport"),
    ("STATION TOTAL TUNIS", "Transport"),
    ("STATION AGIL", "Transport"),
    ("PARKING CENTRE VILLE", "Transport"),
    ("LOUAGE TUNIS SFAX", "Transport"),
    ("METRO TUNIS", "Transport"),
    ("BUS TRANSTU", "Transport"),
    ("LOCATION VOITURE", "Transport"),
    ("TAXI COLLECTIF", "Transport"),
    ("CARBURANT SHELL", "Transport"),

    # Factures
    ("STEG FACTURE", "Factures"),
    ("SONEDE EAU", "Factures"),
    ("TOPNET INTERNET", "Factures"),
    ("FACTURE ELECTRICITE", "Factures"),
    ("FACTURE EAU SONEDE", "Factures"),
    ("REGLEMENT FACTURE", "Factures"),
    ("PAIEMENT STEG", "Factures"),
    ("ABONNEMENT INTERNET", "Factures"),

    # Abonnements
    ("OOREDOO TUNISIE", "Abonnements"),
    ("ORANGE TUNISIE", "Abonnements"),
    ("TELECOM TUNISIE", "Abonnements"),
    ("NETFLIX ABONNEMENT", "Abonnements"),
    ("SPOTIFY PREMIUM", "Abonnements"),
    ("RECHARGE MOBILE", "Abonnements"),
    ("FORFAIT MOBILE", "Abonnements"),
    ("ABONNEMENT CANAL", "Abonnements"),

    # Santé
    ("PHARMACIE CENTRALE", "Santé"),
    ("CLINIQUE TUNIS", "Santé"),
    ("MEDECIN CONSULTATION", "Santé"),
    ("PHARMACIE EL KHADRA", "Santé"),
    ("ANALYSE MEDICALE", "Santé"),
    ("HOPITAL CHARLES NICOLE", "Santé"),
    ("DENTISTE TUNIS", "Santé"),
    ("OPTIQUE TUNIS", "Santé"),
    ("PARAPHARMACIE", "Santé"),

    # Loisirs
    ("CINEMA PALACE", "Loisirs"),
    ("RESTAURANT TUNIS", "Loisirs"),
    ("CAFE TUNIS", "Loisirs"),
    ("PISCINE MUNICIPALE", "Loisirs"),
    ("BOWLING TUNIS", "Loisirs"),
    ("LIBRAIRIE TUNIS", "Loisirs"),
    ("RESTAURANT PIZZA", "Loisirs"),
    ("FAST FOOD TUNIS", "Loisirs"),
    ("CONCERT TUNIS", "Loisirs"),
    ("SPORT CLUB", "Loisirs"),

    # Éducation
    ("UNIVERSITE TUNIS", "Éducation"),
    ("ECOLE PRIVEE TUNIS", "Éducation"),
    ("COURS PARTICULIERS", "Éducation"),
    ("LIBRAIRIE SCOLAIRE", "Éducation"),
    ("FORMATION TUNIS", "Éducation"),
    ("INSCRIPTION UNIVERSITE", "Éducation"),
    ("FOURNITURES SCOLAIRES", "Éducation"),

    # Revenu
    ("SALAIRE MENSUEL", "Revenu"),
    ("VIREMENT SALAIRE", "Revenu"),
    ("VIRT SALAIRE", "Revenu"),
    ("REMBOURSEMENT", "Revenu"),
    ("PRIME ANNUELLE", "Revenu"),
    ("FREELANCE PAIEMENT", "Revenu"),
    ("VIREMENT RECU", "Revenu"),
]

def generate_dataset(n=2000):
    rows = []
    base_date = datetime.now() - timedelta(days=365)
    for _ in range(n):
        desc, cat = random.choice(TRANSACTIONS_DATA)
        # Ajoute du bruit pour varier les descriptions
        noise = ["", " TUNIS", " TN", " 01", " 02", f" {random.randint(1,99):02d}"]
        description = desc + random.choice(noise)
        rows.append({"description": description, "category": cat})
    return pd.DataFrame(rows)