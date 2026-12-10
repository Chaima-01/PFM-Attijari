"""
Génère deux fichiers volontairement « sales » pour s'entraîner aux étapes
d'une analyse de données :

  clients_bruts.csv        10 000 clients (plus des doublons)
  transactions_brutes.csv  environ 80 000 transactions de ces clients

Usage : python generer_donnees.py      (aucune dépendance externe)
Le résultat est reproductible (graine fixe). Toutes les données sont fictives.
"""
import csv
import random
from datetime import date, timedelta

random.seed(2026)

N_CLIENTS = 10_000
N_TRANSACTIONS = 80_000

MOIS_FR = ["janvier", "février", "mars", "avril", "mai", "juin",
           "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
VALEURS_MANQUANTES = ["", "", "", "N/A", "null", "-", "NaN", "?"]


def p(prob):
    return random.random() < prob


def manquant():
    return random.choice(VALEURS_MANQUANTES)


def formater_date(d, part_propre=0.70):
    if p(part_propre):
        return d.isoformat()                      # 2026-03-14 (format attendu)
    f = random.choice(["fr", "us", "texte", "compact", "fr_tiret"])
    if f == "fr":
        return d.strftime("%d/%m/%Y")             # 14/03/2026
    if f == "us":
        return d.strftime("%m-%d-%Y")             # 03-14-2026
    if f == "texte":
        return f"{d.day} {MOIS_FR[d.month - 1]} {d.year}"
    if f == "compact":
        return d.strftime("%Y%m%d")               # 20260314
    return d.strftime("%d-%m-%y")                 # 14-03-26


def salir_casse(s):
    return random.choice([s.upper(), s.lower(), "  " + s, s + " ", s.replace(" ", "  ")])


def ecrire_csv(chemin, lignes):
    with open(chemin, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=list(lignes[0]))
        w.writeheader()
        w.writerows(lignes)
    print(f"{len(lignes):>6} lignes écrites dans {chemin}")


def ajouter_doublons(lignes, n_exacts, n_conflits=0, champ_conflit=None, valeur_conflit=None):
    for _ in range(n_exacts):
        lignes.append(dict(random.choice(lignes)))
    for _ in range(n_conflits):
        l = dict(random.choice(lignes))
        l[champ_conflit] = valeur_conflit()
        lignes.append(l)


# ══════════════════════════════════════════════════════════════════
# 1. Clients
# ══════════════════════════════════════════════════════════════════
PRENOMS_H = ["Mohamed", "Ahmed", "Ali", "Youssef", "Omar", "Karim", "Hamza", "Amine",
             "Bilel", "Walid", "Sami", "Mehdi", "Nizar", "Aymen", "Fares", "Skander"]
PRENOMS_F = ["Fatma", "Amira", "Salma", "Ines", "Mariem", "Sarra", "Nour", "Rania",
             "Chaima", "Yasmine", "Asma", "Hiba", "Emna", "Olfa", "Rim", "Sonia"]
NOMS = ["Ben Ali", "Trabelsi", "Jebali", "Gharbi", "Hammami", "Bouazizi", "Mejri",
        "Ayari", "Sassi", "Chaabane", "Khelifi", "Dridi", "Ferchichi", "Mansouri",
        "Bouzid", "Jlassi", "Riahi", "Zouari", "Baccouche", "Kammoun", "Ellouze", "Masmoudi"]
VILLES = {
    "Tunis":    ["tunis", "TUNIS", "Tuniss", "Tunis ", "Tunis-ville"],
    "Sfax":     ["sfax", "SFAX", "Sfaks", " Sfax"],
    "Sousse":   ["sousse", "SOUSSE", "Souse"],
    "Ariana":   ["ariana", "ARIANA", "Aryana"],
    "Nabeul":   ["nabeul", "NABEUL", "Nabel"],
    "Bizerte":  ["bizerte", "Binzert", "BIZERTE"],
    "Monastir": ["monastir", "MONASTIR", "Monastyr"],
    "Gabès":    ["Gabes", "gabès", "GABES"],
    "Kairouan": ["kairouan", "Kairaouan", "KAIROUAN"],
}
POIDS_VILLES = [30, 14, 12, 10, 8, 7, 7, 6, 6]
SEXE = {"F": ["Femme", "f", "F ", "female", "FEMME"], "M": ["Homme", "m", "H", "male", "HOMME"]}
SITUATIONS = {"Célibataire": ["celibataire", "Celib.", "single", "CELIBATAIRE"],
              "Marié(e)":    ["Marie", "marié", "Mariée", "married"],
              "Divorcé(e)":  ["divorce", "Divorcée"],
              "Veuf(ve)":    ["veuf", "Veuve"]}
TYPES_COMPTE = {"Courant": ["courant", "CC", "COURANT"],
                "Épargne":  ["Epargne", "epargne", "Savings"],
                "Premium":  ["premium", "PREMIUM", "Prem."]}
DOMAINES = ["example.com", "example.org", "example.net", "mail.example"]
REF_CLIENTS = {}   # client_id -> sexe (pour garder les transactions cohérentes)


def formater_revenu(x):
    if p(0.75):
        return f"{x:.3f}"
    f = random.choice(["virgule", "devise", "milliers", "k", "espaces"])
    if f == "virgule":
        return f"{x:.3f}".replace(".", ",")
    if f == "devise":
        return random.choice([f"{x:.0f} TND", f"{x:.0f} DT", f"TND {x:.0f}"])
    if f == "milliers":
        return f"{x:,.3f}".replace(",", " ").replace(".", ",")   # 2 500,000
    if f == "k":
        return f"{x / 1000:.1f}k"                                 # 2.5k
    return f"  {x:.2f} "


def formater_telephone(n):
    if p(0.6):
        return f"+216 {n[:2]} {n[2:5]} {n[5:]}"
    return random.choice([n, f"00216{n}", f"{n[:2]}-{n[2:5]}-{n[5:]}", f"216{n}",
                          n[:7], f"+216{n}0", f"({n[:2]}) {n[2:]}"])


def generer_clients():
    lignes = []
    for i in range(1, N_CLIENTS + 1):
        cid = f"C{i:05d}"
        sexe = random.choice("FM")
        prenom = random.choice(PRENOMS_F if sexe == "F" else PRENOMS_H)
        nom = random.choice(NOMS)
        naissance = date(1950, 1, 1) + timedelta(days=random.randint(0, 365 * 55))
        age = (date(2026, 7, 1) - naissance).days // 365
        inscription = date(2015, 1, 1) + timedelta(days=random.randint(0, 365 * 11 + 150))
        ville = random.choices(list(VILLES), POIDS_VILLES)[0]
        situation = random.choices(list(SITUATIONS), [40, 48, 9, 3])[0]
        enfants = 0 if situation == "Célibataire" else random.choices(range(6), [25, 25, 28, 14, 6, 2])[0]
        compte = random.choices(list(TYPES_COMPTE), [60, 30, 10])[0]
        revenu = round(random.lognormvariate(7.6, 0.45), 3)       # médiane ≈ 2 000 TND
        if compte == "Premium":
            revenu *= 3
        email = f"{prenom}.{nom.replace(' ', '')}{random.randint(1, 999)}@{random.choice(DOMAINES)}".lower()
        tel = random.choice("2459") + "".join(random.choice("0123456789") for _ in range(7))
        REF_CLIENTS[cid] = sexe

        # ── on salit ──
        r = {
            "client_id": cid,
            "nom": salir_casse(nom) if p(0.12) else nom,
            "prenom": salir_casse(prenom) if p(0.12) else prenom,
            "sexe": random.choice(SEXE[sexe]) if p(0.20) else sexe,
            "date_naissance": formater_date(naissance),
            "age": str(age),
            "ville": random.choice(VILLES[ville]) if p(0.18) else ville,
            "email": email,
            "telephone": formater_telephone(tel),
            "date_inscription": formater_date(inscription),
            "revenu_mensuel": formater_revenu(revenu),
            "situation_familiale": random.choice(SITUATIONS[situation]) if p(0.15) else situation,
            "nb_enfants": str(enfants),
            "type_compte": random.choice(TYPES_COMPTE[compte]) if p(0.15) else compte,
        }
        if p(0.04):   # âge incohérent avec la date de naissance
            r["age"] = str(age + random.choice([-12, -5, 3, 10, 20]))
        if p(0.03):   # e-mail invalide
            r["email"] = random.choice([email.replace("@", ""), email.replace("@", "@@"),
                                        email.split("@")[0] + "@", email.replace(".", ",", 1),
                                        email.upper()])
        if p(0.02):   # inscription avant la naissance
            r["date_inscription"] = formater_date(naissance - timedelta(days=random.randint(100, 3000)))
        if p(0.02):
            r["nb_enfants"] = random.choice(["deux", "1.5", "-1", "12", "trois"])

        # valeurs manquantes
        for col, prob in [("sexe", 0.03), ("date_naissance", 0.04), ("age", 0.06),
                          ("ville", 0.05), ("email", 0.07), ("telephone", 0.06),
                          ("revenu_mensuel", 0.08), ("situation_familiale", 0.05),
                          ("nb_enfants", 0.05), ("type_compte", 0.02)]:
            if p(prob):
                r[col] = manquant()
        lignes.append(r)

    # anomalies ponctuelles
    for val in ["250000.000", "999999", "-1500", "0", "1.5", "75000000"]:
        random.choice(lignes)["revenu_mensuel"] = val
    for val in ["-3", "0", "150", "212", "999", "7"]:
        random.choice(lignes)["age"] = val
    for val in ["2026-02-30", "1850-05-12", "2031-01-01", "31/11/1990", "00/00/0000"]:
        random.choice(lignes)["date_naissance"] = val
    for _ in range(8):
        random.choice(lignes)["client_id"] = ""

    # doublons exacts + même personne inscrite deux fois sous un autre identifiant
    ajouter_doublons(lignes, n_exacts=180)
    for k in range(70):
        l = dict(random.choice(lignes[:N_CLIENTS]))
        l["client_id"] = f"C{N_CLIENTS + 1 + k:05d}"
        l["nom"] = salir_casse(l["nom"]) if l["nom"] else l["nom"]
        l["telephone"] = manquant() if p(0.5) else l["telephone"]
        lignes.append(l)
    # même identifiant, informations différentes
    ajouter_doublons(lignes, 0, n_conflits=25, champ_conflit="ville",
                     valeur_conflit=lambda: random.choice(list(VILLES)))

    random.shuffle(lignes)
    return lignes


# ══════════════════════════════════════════════════════════════════
# 2. Transactions
# ══════════════════════════════════════════════════════════════════
# commerçant -> (catégorie, montant min, montant max)
COMMERCANTS = {
    "Monoprix Lac":        ("Alimentation", 15, 120),
    "Carrefour La Marsa":  ("Alimentation", 20, 250),
    "Géant Mall":          ("Alimentation", 25, 300),
    "Aziza":               ("Alimentation", 5, 60),
    "STEG":                ("Factures", 40, 180),
    "SONEDE":              ("Factures", 15, 60),
    "Topnet":              ("Abonnements", 35, 70),
    "Ooredoo":             ("Abonnements", 20, 60),
    "Netflix":             ("Abonnements", 30, 45),
    "Bolt":                ("Transport", 4, 25),
    "Agil Station":        ("Transport", 30, 120),
    "Transtu":             ("Transport", 1, 10),
    "Pharmacie Centrale":  ("Santé", 8, 90),
    "Clinique Pasteur":    ("Santé", 60, 400),
    "Zara Tunisia City":   ("Shopping", 50, 350),
    "Jumia":               ("Shopping", 20, 500),
    "Baguette & Baguette": ("Restaurants", 8, 40),
    "Pizza Hut Lac":       ("Restaurants", 25, 90),
    "Cinéma Pathé":        ("Loisirs", 12, 40),
}
PAIEMENTS = ["Carte", "Espèces", "Virement"]
VARIANTES_CATEGORIE = {
    "Alimentation": ["alimentation", "ALIMENTATION", "Alimentaion", "Alim.", "Food", " Alimentation "],
    "Factures":     ["factures", "Facture", "FACTURES", "Bills"],
    "Abonnements":  ["abonnements", "Abonnement", "Abonements", "Subscriptions"],
    "Transport":    ["transport", "TRANSPORT", " Transport", "Transpot"],
    "Santé":        ["Sante", "santé", "SANTE", "Santee"],
    "Shopping":     ["shopping", "Shoping", "SHOPPING"],
    "Restaurants":  ["restaurants", "Restaurant", "Resto"],
    "Loisirs":      ["loisirs", "Loisir", "LOISIRS"],
    "Revenu":       ["revenu", "Revenus", "SALAIRE"],
}
VARIANTES_PAIEMENT = {
    "Carte":    ["CB", "carte bancaire", "CARTE", "carte"],
    "Espèces":  ["especes", "Cash", "ESPECES", "espèce"],
    "Virement": ["VIR", "virement", "Vir. bancaire"],
}


def formater_montant(x):
    """x est le montant signé correct (dépense négative)."""
    if p(0.72):
        return f"{x:.3f}"
    f = random.choice(["virgule", "devise", "espaces", "milliers", "court", "signe"])
    if f == "virgule":
        return f"{x:.3f}".replace(".", ",")       # -45,500
    if f == "devise":
        return f"{x:.3f} TND"
    if f == "espaces":
        return f"  {x:.2f} "
    if f == "milliers":
        s = f"{abs(x):,.3f}".replace(",", " ").replace(".", ",")
        return ("-" if x < 0 else "") + s         # -1 250,000
    if f == "court":
        return str(round(x, 1))
    return f"{abs(x):.3f}"                        # signe perdu : dépense en positif


def salir_client_id(cid):
    n = int(cid[1:])
    return random.choice([cid.lower(), str(n), f"C-{n:05d}", f" {cid}", f"C{n}"])


def generer_transactions():
    debut = date(2026, 1, 1)
    ids_clients = list(REF_CLIENTS)
    # quelques clients très actifs, beaucoup de clients peu actifs
    poids = [random.paretovariate(1.5) for _ in ids_clients]
    lignes = []
    next_id = 1_000_001

    for client in random.choices(ids_clients, poids, k=N_TRANSACTIONS):
        d = debut + timedelta(days=random.randint(0, 180))
        if p(0.06):
            merchant, cat = random.choice([("Salaire", "Revenu"), ("Virement reçu", "Revenu")])
            montant = round(random.uniform(900, 4500), 3)
            paiement = "Virement"
            desc = "Salaire mensuel" if merchant == "Salaire" else "Virement entrant"
        else:
            merchant = random.choice(list(COMMERCANTS))
            cat, lo, hi = COMMERCANTS[merchant]
            montant = -round(random.uniform(lo, hi), 3)
            paiement = random.choice(PAIEMENTS)
            desc = f"Paiement {merchant}"

        devise = "TND"
        m_txt = random.choice([merchant.upper(), merchant.lower(), "  " + merchant,
                               merchant + "  ", merchant.split()[0]]) if p(0.15) else merchant
        c_txt = random.choice(VARIANTES_CATEGORIE[cat]) if p(0.18) else cat
        pay_txt = random.choice(VARIANTES_PAIEMENT[paiement]) if p(0.20) else paiement
        cli_txt = salir_client_id(client) if p(0.08) else client
        if p(0.10):
            devise = random.choice(["tnd", "DT", "TND ", "dinar"])
        if p(0.03):                               # montant réellement en euros
            devise = "EUR"
            montant = round(montant / 3.4, 2)
        if p(0.04):                               # catégorie incohérente avec le commerçant
            c_txt = random.choice([c for c in VARIANTES_CATEGORIE if c != cat])

        r = {
            "transaction_id": str(next_id),
            "client_id": cli_txt,
            "date": formater_date(d),
            "merchant": m_txt,
            "category": c_txt,
            "amount": formater_montant(montant),
            "currency": devise,
            "payment_method": pay_txt,
            "description": desc,
        }
        for col, prob in [("category", 0.05), ("merchant", 0.03), ("amount", 0.02),
                          ("date", 0.02), ("payment_method", 0.04), ("client_id", 0.01)]:
            if p(prob):
                r[col] = manquant()
        if p(0.10):
            r["description"] = ""
        lignes.append(r)
        next_id += 1

    # client inconnu (absent de la table clients)
    for _ in range(120):
        random.choice(lignes)["client_id"] = f"C{random.randint(20000, 99999):05d}"
    for val in ["99999.000", "-150000.000", "-87500.000", "0.000", "0", "-0.001",
                "-45000", "120000", "-0.0", "-250000.500"]:
        random.choice(lignes)["amount"] = val
    for val in ["2026-02-30", "31/04/2026", "2027-11-05", "1926-03-12", "2026-13-01",
                "2025-06-31", "29/02/2026", "2030-01-01"]:
        random.choice(lignes)["date"] = val
    for val in ["abc", "45..5", "--20", "12,5,0", "TND", "#VALEUR!", "1e3", "-"]:
        random.choice(lignes)["amount"] = val
    for _ in range(30):
        random.choice(lignes)["transaction_id"] = ""

    ajouter_doublons(lignes, n_exacts=2400)
    for _ in range(800):  # quasi-doublons
        l = dict(random.choice(lignes))
        l["merchant"] = (l["merchant"] or "").upper()
        l["description"] = l["description"].strip() + " "
        lignes.append(l)
    ajouter_doublons(lignes, 0, n_conflits=300, champ_conflit="amount",
                     valeur_conflit=lambda: f"{-round(random.uniform(5, 200), 3):.3f}")

    random.shuffle(lignes)
    return lignes


if __name__ == "__main__":
    ecrire_csv("clients_bruts.csv", generer_clients())
    ecrire_csv("transactions_brutes.csv", generer_transactions())
