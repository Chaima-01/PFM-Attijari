# %% [markdown]
# # Nettoyage des données : clients et transactions
#
# Ce notebook suit les étapes d'une analyse de données :
#
# 1. **Comprendre** les données brutes
# 2. **Nettoyer** la table `clients`
# 3. **Nettoyer** la table `transactions`
# 4. **Vérifier** la qualité du résultat
# 5. **Explorer** rapidement les données propres
#
# Chaque décision est notée dans un journal (`journal_nettoyage.md`).
# Les lignes écartées ne sont pas perdues : elles vont dans `rejets_*.csv` avec leur motif.
#
# Fichiers produits : `clients_propres.csv`, `transactions_propres.csv`,
# `rejets_clients.csv`, `rejets_transactions.csv`, `journal_nettoyage.md`, `figures/`.

# %%
import re
import sys
import unicodedata
from datetime import date, datetime
from pathlib import Path

import pandas as pd

if "ipykernel" not in sys.modules:          # exécution en script : pas de fenêtre graphique
    import matplotlib
    matplotlib.use("Agg")
import matplotlib.pyplot as plt

pd.set_option("display.width", 160)
pd.set_option("display.max_columns", 20)

DOSSIER = Path(".")
DATE_REFERENCE = date(2026, 7, 1)           # date à laquelle on calcule l'âge
PERIODE = (date(2026, 1, 1), date(2026, 6, 30))
TAUX_EUR_TND = 3.4

journal = []          # (table, étape, décision, lignes concernées)
rejets = {"clients": [], "transactions": []}


def noter(table, etape, decision, n):
    journal.append({"table": table, "étape": etape, "décision": decision, "lignes": int(n)})
    print(f"[{table}] {etape} : {decision} → {int(n)} ligne(s)")


def rejeter(table, df_rejet, motif):
    if len(df_rejet):
        rejets[table].append(df_rejet.assign(motif_rejet=motif))
    return len(df_rejet)


# %% [markdown]
# ## Outils de nettoyage
#
# Petites fonctions réutilisées pour les deux tables.

# %%
VALEURS_MANQUANTES = {"", "n/a", "null", "-", "nan", "?"}
MOIS_FR = ["janvier", "février", "mars", "avril", "mai", "juin",
           "juillet", "août", "septembre", "octobre", "novembre", "décembre"]


def sans_accents(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))


def cle(s):
    """Forme de comparaison : minuscules, sans accents, espaces réduits."""
    if pd.isna(s):
        return s
    return re.sub(r"\s+", " ", sans_accents(str(s)).lower()).strip()


def nettoyer_texte(df):
    """Supprime les espaces autour du texte et remplace les valeurs manquantes déguisées par NA."""
    df = df.apply(lambda col: col.str.strip())
    return df.mask(df.apply(lambda col: col.str.lower().isin(VALEURS_MANQUANTES)))


def parse_date(s, date_max):
    """Lit les 6 formats rencontrés. Renvoie NaT si la date est illisible ou impossible."""
    if pd.isna(s):
        return pd.NaT
    s = s.strip().lower()
    formats = [(r"\d{4}-\d{2}-\d{2}", "%Y-%m-%d"), (r"\d{2}/\d{2}/\d{4}", "%d/%m/%Y"),
               (r"\d{2}-\d{2}-\d{4}", "%m-%d-%Y"), (r"\d{8}", "%Y%m%d"),
               (r"\d{2}-\d{2}-\d{2}", "%d-%m-%y")]
    try:
        m = re.fullmatch(r"(\d{1,2}) (\w+) (\d{4})", s)
        if m and m.group(2) in MOIS_FR:
            return datetime(int(m.group(3)), MOIS_FR.index(m.group(2)) + 1, int(m.group(1)))
        for motif, fmt in formats:
            if re.fullmatch(motif, s):
                d = datetime.strptime(s, fmt)
                if fmt.endswith("%y") and d.date() > date_max:   # année sur 2 chiffres : « 60 » = 1960
                    d = d.replace(year=d.year - 100)
                return d
    except ValueError:                       # ex. 2026-02-30
        return pd.NaT
    return pd.NaT


def parse_nombre(s):
    """'-1 250,000', '2500 DT', '2.5k', '45.500 TND' → float. Renvoie NA si illisible."""
    if pd.isna(s):
        return float("nan")
    t = s.lower().replace("tnd", "").replace("dt", "").replace(" ", "").replace(" ", "")
    mult = 1000 if t.endswith("k") else 1
    t = t.rstrip("k")
    if "," in t and "." in t:
        return float("nan")
    t = t.replace(",", ".")
    if re.fullmatch(r"-?\d+(\.\d+)?", t):    # « 1e3 », « 45..5 », « --20 » sont refusés
        return float(t) * mult
    return float("nan")


def harmoniser(serie, correspondance, table, colonne):
    """Applique une table de correspondance ; signale les valeurs inconnues."""
    avant = serie.notna()
    res = serie.map(lambda v: correspondance.get(cle(v)) if pd.notna(v) else pd.NA)
    inconnues = serie[avant & res.isna()].unique()
    modifiees = (avant & (res != serie)).sum()
    noter(table, f"Harmoniser {colonne}", f"{serie.nunique()} valeurs → {res.nunique()}", modifiees)
    if len(inconnues):
        noter(table, f"Harmoniser {colonne}", f"valeurs inconnues mises à NA : {list(inconnues)[:5]}",
              (avant & res.isna()).sum())
    return res


def resume_qualite(df, nom):
    brut = df.apply(lambda c: c.str.strip().str.lower().isin(VALEURS_MANQUANTES)).sum()
    return pd.DataFrame({
        "valeurs distinctes": df.nunique(),
        "manquantes (toutes formes)": brut,
        "% manquantes": (brut / len(df) * 100).round(1),
        "exemple": df.iloc[0],
    }).rename_axis(nom)


# %% [markdown]
# ## Étape 1 : comprendre les données
#
# On lit **tout en texte** (`dtype=str`) pour que pandas ne devine pas les types à notre place.

# %%
clients_bruts = pd.read_csv(DOSSIER / "clients_bruts.csv", dtype=str, keep_default_na=False)
tx_brutes = pd.read_csv(DOSSIER / "transactions_brutes.csv", dtype=str, keep_default_na=False)

print("clients      :", clients_bruts.shape, "| doublons exacts :", clients_bruts.duplicated().sum())
print("transactions :", tx_brutes.shape, "| doublons exacts :", tx_brutes.duplicated().sum())
clients_bruts.head()

# %%
resume_qualite(clients_bruts, "clients")

# %%
resume_qualite(tx_brutes, "transactions")

# %% [markdown]
# **Ce qu'on observe** : valeurs manquantes sous plusieurs formes, doublons,
# beaucoup trop de valeurs distinctes pour des colonnes comme `sexe` (18 au lieu de 2),
# `ville` (45 au lieu de 9) ou `category` (49 au lieu de 9), et des colonnes numériques
# ou de dates stockées en texte dans plusieurs formats. On traite tout cela table par table.
#
# ## Étape 2 : nettoyer les clients

# %%
T = "clients"
c = nettoyer_texte(clients_bruts)
noter(T, "Valeurs manquantes", "N/A, null, -, NaN, ?, vide → NA",
      clients_bruts.apply(lambda s: s.str.strip().str.lower().isin(VALEURS_MANQUANTES)).sum().sum())

n = c.duplicated().sum()
c = c.drop_duplicates()
noter(T, "Doublons exacts", "supprimés", n)

# Identifiant client : c00042, 42, C-00042, C42 → C00042
def normaliser_client_id(v):
    if pd.isna(v):
        return pd.NA
    chiffres = re.sub(r"\D", "", v)
    return f"C{int(chiffres):05d}" if chiffres else pd.NA

c["client_id"] = c["client_id"].map(normaliser_client_id)
n = rejeter(T, c[c["client_id"].isna()], "identifiant client manquant")
c = c[c["client_id"].notna()]
noter(T, "client_id", "lignes sans identifiant rejetées", n)

# %% [markdown]
# ### Texte : noms, sexe, ville, situation, type de compte

# %%
for col in ["nom", "prenom"]:
    avant = c[col].copy()
    c[col] = c[col].str.replace(r"\s+", " ", regex=True).str.title()
    noter(T, f"Texte {col}", "espaces réduits, casse « Titre »", (avant != c[col]).sum())

c["sexe"] = harmoniser(c["sexe"], {"f": "F", "femme": "F", "female": "F",
                                   "m": "M", "h": "M", "homme": "M", "male": "M"}, T, "sexe")

VILLES = ["Tunis", "Sfax", "Sousse", "Ariana", "Nabeul", "Bizerte", "Monastir", "Gabès", "Kairouan"]
corr_villes = {cle(v): v for v in VILLES} | {
    "tuniss": "Tunis", "tunis-ville": "Tunis", "sfaks": "Sfax", "souse": "Sousse",
    "aryana": "Ariana", "nabel": "Nabeul", "binzert": "Bizerte", "monastyr": "Monastir",
    "kairaouan": "Kairouan"}
c["ville"] = harmoniser(c["ville"], corr_villes, T, "ville")

c["situation_familiale"] = harmoniser(c["situation_familiale"], {
    "celibataire": "Célibataire", "celib.": "Célibataire", "single": "Célibataire",
    "marie(e)": "Marié(e)", "marie": "Marié(e)", "mariee": "Marié(e)", "married": "Marié(e)",
    "divorce(e)": "Divorcé(e)", "divorce": "Divorcé(e)", "divorcee": "Divorcé(e)",
    "veuf(ve)": "Veuf(ve)", "veuf": "Veuf(ve)", "veuve": "Veuf(ve)"}, T, "situation_familiale")

c["type_compte"] = harmoniser(c["type_compte"], {
    "courant": "Courant", "cc": "Courant", "epargne": "Épargne", "savings": "Épargne",
    "premium": "Premium", "prem.": "Premium"}, T, "type_compte")

# %% [markdown]
# ### Dates, âge et cohérence
#
# Règles :
# - une date illisible ou impossible (`2026-02-30`) devient NA ;
# - un client doit avoir entre 18 et 100 ans ;
# - l'inscription doit être postérieure à la naissance et antérieure à juillet 2026 ;
# - **l'âge est recalculé** à partir de la date de naissance (plus fiable que l'âge saisi).

# %%
naiss = c["date_naissance"].map(lambda s: parse_date(s, DATE_REFERENCE))
noter(T, "date_naissance", "date illisible ou impossible → NA", (c["date_naissance"].notna() & naiss.isna()).sum())
naiss = pd.to_datetime(naiss)
age_calcule = naiss.map(lambda d: DATE_REFERENCE.year - d.year - ((DATE_REFERENCE.month, DATE_REFERENCE.day) < (d.month, d.day))
                        if pd.notna(d) else pd.NA).astype("Int64")
hors_bornes = age_calcule.notna() & ~age_calcule.between(18, 100)
noter(T, "date_naissance", "âge hors de 18-100 ans → NA", hors_bornes.sum())
naiss[hors_bornes] = pd.NaT
age_calcule[hors_bornes] = pd.NA

inscr = pd.to_datetime(c["date_inscription"].map(lambda s: parse_date(s, DATE_REFERENCE)))
noter(T, "date_inscription", "date illisible ou impossible → NA", (c["date_inscription"].notna() & inscr.isna()).sum())
incoherente = inscr.notna() & naiss.notna() & (inscr <= naiss)
noter(T, "date_inscription", "inscription avant la naissance → NA", incoherente.sum())
inscr[incoherente] = pd.NaT

age_saisi = pd.to_numeric(c["age"], errors="coerce").astype("Int64")
ecart = age_saisi.notna() & age_calcule.notna() & ((age_saisi - age_calcule).abs() > 1)
noter(T, "age", "âge saisi incohérent avec la naissance → recalculé", ecart.sum())
age_saisi_ok = age_saisi.where(age_saisi.between(18, 100))
noter(T, "age", "âge aberrant (<18 ou >100) sans date de naissance → NA",
      (age_saisi.notna() & age_saisi_ok.isna() & age_calcule.isna()).sum())
c["date_naissance"] = naiss.dt.date
c["date_inscription"] = inscr.dt.date
c["age"] = age_calcule.fillna(age_saisi_ok)

# %% [markdown]
# ### Contacts : e-mail et téléphone

# %%
email = c["email"].str.lower()
valide = email.str.fullmatch(r"[\w.+-]+@[\w-]+(\.[\w-]+)+", na=False)
noter(T, "email", "adresse invalide → NA", (email.notna() & ~valide).sum())
c["email"] = email.where(valide)


def normaliser_telephone(v):
    if pd.isna(v):
        return pd.NA
    chiffres = re.sub(r"\D", "", v)
    if len(chiffres) > 8 and chiffres.startswith("00216"):
        chiffres = chiffres[5:]
    elif len(chiffres) > 8 and chiffres.startswith("216"):
        chiffres = chiffres[3:]
    return f"+216{chiffres}" if re.fullmatch(r"[2459]\d{7}", chiffres) else pd.NA


tel = c["telephone"].map(normaliser_telephone)
noter(T, "telephone", "format unifié +216XXXXXXXX", (tel.notna() & (tel != c["telephone"])).sum())
noter(T, "telephone", "numéro invalide (longueur) → NA", (c["telephone"].notna() & tel.isna()).sum())
c["telephone"] = tel

# %% [markdown]
# ### Nombres : revenu et nombre d'enfants
#
# Règle métier pour le revenu mensuel : il doit être entre **100 et 100 000 TND**.
# En dehors, la valeur est jugée aberrante et mise à NA (le client est conservé).

# %%
revenu = c["revenu_mensuel"].map(parse_nombre)
noter(T, "revenu_mensuel", "texte converti en nombre (virgule, DT, k…)",
      (c["revenu_mensuel"].notna() & (revenu.astype(str) != c["revenu_mensuel"])).sum())
noter(T, "revenu_mensuel", "illisible → NA", (c["revenu_mensuel"].notna() & revenu.isna()).sum())
aberrant = revenu.notna() & ~revenu.between(100, 100_000)
noter(T, "revenu_mensuel", "aberrant (hors 100-100 000 TND) → NA", aberrant.sum())
c["revenu_mensuel"] = revenu.mask(aberrant).round(3)

enfants = c["nb_enfants"].replace({"un": "1", "deux": "2", "trois": "3", "quatre": "4"})
enfants = pd.to_numeric(enfants.where(enfants.str.fullmatch(r"\d+", na=False)), errors="coerce")
invalide = c["nb_enfants"].notna() & (enfants.isna() | ~enfants.between(0, 10))
noter(T, "nb_enfants", "valeur invalide (1.5, -1, 12…) → NA ; « deux » → 2", invalide.sum())
c["nb_enfants"] = enfants.where(enfants.between(0, 10)).astype("Int64")

# %% [markdown]
# ### Doublons après normalisation
#
# 1. **Même identifiant, informations différentes** : on garde la ligne la plus complète.
# 2. **Même personne, deux identifiants** : même e-mail **et** même date de naissance.
#    On garde le plus petit identifiant et on retient la correspondance, pour rattacher
#    les transactions au bon client.

# %%
n = c.duplicated().sum()
c = c.drop_duplicates()
noter(T, "Doublons", "doublons révélés par la normalisation supprimés", n)

c["_manquants"] = c.isna().sum(axis=1)
c = c.sort_values(["client_id", "_manquants"])
conflits = c.duplicated("client_id", keep="first")
n = rejeter(T, c[conflits].drop(columns="_manquants"), "même identifiant, informations différentes")
c = c[~conflits].drop(columns="_manquants")
noter(T, "Doublons", "même client_id en conflit : ligne la plus complète conservée", n)

cle_personne = c["email"].notna() & c["date_naissance"].notna()
double = c[cle_personne].duplicated(["email", "date_naissance"], keep="first")
doublons_personne = c[cle_personne][double]
gardes = c[cle_personne].drop_duplicates(["email", "date_naissance"]).set_index(["email", "date_naissance"])["client_id"]
FUSION = {row.client_id: gardes[(row.email, row.date_naissance)] for row in doublons_personne.itertuples()}
n = rejeter(T, doublons_personne, "même personne sous un autre identifiant")
c = c.drop(doublons_personne.index)
noter(T, "Doublons", "même personne (e-mail + naissance) : identifiants fusionnés", n)

clients = c.sort_values("client_id").reset_index(drop=True)
print(f"\nClients propres : {len(clients)} (sur {len(clients_bruts)} lignes brutes)")
clients.head()

# %% [markdown]
# ## Étape 3 : nettoyer les transactions

# %%
T = "transactions"
t = nettoyer_texte(tx_brutes)
noter(T, "Valeurs manquantes", "N/A, null, -, NaN, ?, vide → NA",
      tx_brutes.apply(lambda s: s.str.strip().str.lower().isin(VALEURS_MANQUANTES)).sum().sum())

n = t.duplicated().sum()
t = t.drop_duplicates()
noter(T, "Doublons exacts", "supprimés", n)

n = rejeter(T, t[t["transaction_id"].isna()], "identifiant de transaction manquant")
t = t[t["transaction_id"].notna()]
noter(T, "transaction_id", "lignes sans identifiant rejetées", n)

avant = t["client_id"].copy()
t["client_id"] = t["client_id"].map(normaliser_client_id)
noter(T, "client_id", "format unifié C00000", (avant.notna() & (avant != t["client_id"])).sum())
t["client_id"] = t["client_id"].replace(FUSION)
noter(T, "client_id", "rattaché au client conservé après fusion", avant.map(normaliser_client_id).isin(FUSION).sum())

# %% [markdown]
# ### Commerçant et catégorie
#
# - Le commerçant est ramené à son nom officiel (casse, espaces, nom tronqué).
# - S'il manque, on le **retrouve dans la description** (« Paiement Monoprix Lac »).
# - La catégorie est ensuite **déduite du commerçant**, ce qui corrige les catégories
#   incohérentes et complète les manquantes. Sans commerçant, on harmonise la catégorie saisie.

# %%
COMMERCANTS = {
    "Monoprix Lac": "Alimentation", "Carrefour La Marsa": "Alimentation", "Géant Mall": "Alimentation",
    "Aziza": "Alimentation", "STEG": "Factures", "SONEDE": "Factures", "Topnet": "Abonnements",
    "Ooredoo": "Abonnements", "Netflix": "Abonnements", "Bolt": "Transport", "Agil Station": "Transport",
    "Transtu": "Transport", "Pharmacie Centrale": "Santé", "Clinique Pasteur": "Santé",
    "Zara Tunisia City": "Shopping", "Jumia": "Shopping", "Baguette & Baguette": "Restaurants",
    "Pizza Hut Lac": "Restaurants", "Cinéma Pathé": "Loisirs", "Salaire": "Revenu", "Virement reçu": "Revenu",
}
corr_commercants = {cle(m): m for m in COMMERCANTS} | {cle(m.split()[0]): m for m in COMMERCANTS}
t["merchant"] = harmoniser(t["merchant"], corr_commercants, T, "merchant")

def commercant_depuis_description(d):
    if pd.isna(d):
        return pd.NA
    if d.startswith("Paiement "):
        return corr_commercants.get(cle(d[len("Paiement "):]), pd.NA)
    return {"Salaire mensuel": "Salaire", "Virement entrant": "Virement reçu"}.get(d, pd.NA)

manque = t["merchant"].isna()
t.loc[manque, "merchant"] = t.loc[manque, "description"].map(commercant_depuis_description)
noter(T, "merchant", "commerçant manquant retrouvé dans la description", (manque & t["merchant"].notna()).sum())

CATEGORIES = sorted(set(COMMERCANTS.values()))
corr_categories = {cle(x): x for x in CATEGORIES} | {
    "alimentaion": "Alimentation", "alim.": "Alimentation", "food": "Alimentation",
    "facture": "Factures", "bills": "Factures", "abonnement": "Abonnements", "abonements": "Abonnements",
    "subscriptions": "Abonnements", "transpot": "Transport", "santee": "Santé", "shoping": "Shopping",
    "restaurant": "Restaurants", "resto": "Restaurants", "loisir": "Loisirs", "revenus": "Revenu",
    "salaire": "Revenu"}
cat_saisie = harmoniser(t["category"], corr_categories, T, "category")
cat_commercant = t["merchant"].map(COMMERCANTS)
noter(T, "category", "incohérente avec le commerçant → corrigée",
      (cat_saisie.notna() & cat_commercant.notna() & (cat_saisie != cat_commercant)).sum())
noter(T, "category", "manquante → déduite du commerçant", (cat_saisie.isna() & cat_commercant.notna()).sum())
t["category"] = cat_commercant.fillna(cat_saisie)

t["payment_method"] = harmoniser(t["payment_method"], {
    "carte": "Carte", "cb": "Carte", "carte bancaire": "Carte",
    "especes": "Espèces", "espece": "Espèces", "cash": "Espèces",
    "virement": "Virement", "vir": "Virement", "vir. bancaire": "Virement"}, T, "payment_method")

# %% [markdown]
# ### Montant, devise et signe
#
# - Le montant est converti en nombre ; s'il est illisible, la transaction est inutilisable → rejet.
# - Les montants en EUR sont convertis en TND (× 3,4).
# - Convention : **dépense négative, revenu positif**. Un signe perdu est corrigé.
# - Un montant nul est rejeté.

# %%
montant = t["amount"].map(parse_nombre)
n = rejeter(T, t[montant.isna()], "montant manquant ou illisible")
t, montant = t[montant.notna()], montant[montant.notna()]
noter(T, "amount", "montant manquant ou illisible : rejeté", n)
t["amount"] = montant

devise = t["currency"].map(cle)
noter(T, "currency", "tnd, DT, dinar… → TND", (devise.isin(["tnd", "dt", "dinar"]) & (t["currency"] != "TND")).sum())
eur = devise.eq("eur")
t.loc[eur, "amount"] = t.loc[eur, "amount"] * TAUX_EUR_TND
noter(T, "currency", f"montant en EUR converti en TND (× {TAUX_EUR_TND})", eur.sum())
t["devise_origine"] = devise.map({"eur": "EUR"}).fillna("TND")
t["currency"] = "TND"

depense_positive = t["category"].notna() & t["category"].ne("Revenu") & (t["amount"] > 0)
revenu_negatif = t["category"].eq("Revenu") & (t["amount"] < 0)
t.loc[depense_positive | revenu_negatif, "amount"] *= -1
noter(T, "amount", "signe corrigé (dépense écrite en positif)", depense_positive.sum() + revenu_negatif.sum())
t["amount"] = t["amount"].round(3)

nul = t["amount"].abs() < 0.01
n = rejeter(T, t[nul], "montant nul")
t = t[~nul]
noter(T, "amount", "montant nul : rejeté", n)

# %% [markdown]
# ### Valeurs aberrantes
#
# Méthode de l'**écart interquartile (IQR)**, catégorie par catégorie :
# un montant est aberrant si `|montant| > Q3 + 3 × IQR` de sa catégorie.
# On utilise 3 (et non 1,5) pour ne retirer que les valeurs vraiment extrêmes.
# Sans catégorie, on applique un seuil métier de 10 000 TND.

# %%
abs_montant = t["amount"].abs()
groupe = t["category"].fillna("Inconnue")
q1 = abs_montant.groupby(groupe).transform(lambda s: s.quantile(0.25))
q3 = abs_montant.groupby(groupe).transform(lambda s: s.quantile(0.75))
seuil = (q3 + 3 * (q3 - q1)).where(groupe != "Inconnue", 10_000)
print(pd.DataFrame({"seuil haut (TND)": seuil, "catégorie": groupe}).drop_duplicates("catégorie")
      .set_index("catégorie").round(0).sort_index())
aberrant = abs_montant > seuil
print("\nMontants aberrants :", sorted(t.loc[aberrant, "amount"].tolist()))
n = rejeter(T, t[aberrant], "montant aberrant (IQR)")
t = t[~aberrant]
noter(T, "amount", "montant aberrant : rejeté", n)

# %% [markdown]
# ### Dates
#
# Une date illisible, impossible ou hors de la période (janvier-juin 2026) devient NA.
# La transaction est **conservée** (son montant reste utile), mais elle sera exclue
# des analyses par mois.

# %%
d = pd.to_datetime(t["date"].map(lambda s: parse_date(s, date(2026, 12, 31))))
noter(T, "date", "date illisible ou impossible → NA", (t["date"].notna() & d.isna()).sum())
hors = d.notna() & ~d.dt.date.between(*PERIODE)
noter(T, "date", "hors période janvier-juin 2026 → NA", hors.sum())
t["date"] = d.mask(hors).dt.date

# %% [markdown]
# ### Doublons après normalisation et clients inconnus

# %%
t["description"] = t["description"].str.strip()
n = t.duplicated().sum()
t = t.drop_duplicates()
noter(T, "Doublons", "quasi-doublons (identiques après normalisation) supprimés", n)

conflit = t.duplicated("transaction_id", keep="first")
n = rejeter(T, t[conflit], "même identifiant, montant différent")
t = t[~conflit]
noter(T, "Doublons", "même transaction_id en conflit : première ligne conservée", n)

orphelin = ~t["client_id"].isin(clients["client_id"])
n = rejeter(T, t[orphelin], "client absent de la table clients")
t = t[~orphelin]
noter(T, "client_id", "client inconnu ou manquant : rejeté", n)

transactions = t.astype({"transaction_id": "int64"}).sort_values("transaction_id").reset_index(drop=True)
print(f"\nTransactions propres : {len(transactions)} (sur {len(tx_brutes)} lignes brutes)")
transactions.head()

# %% [markdown]
# ## Étape 4 : vérifier la qualité
#
# Des contrôles automatiques : si l'un échoue, le notebook s'arrête.

# %%
controles = {
    "client_id unique":                       clients["client_id"].is_unique,
    "client_id au format C00000":             clients["client_id"].str.fullmatch(r"C\d{5}").all(),
    "sexe ∈ {F, M}":                          clients["sexe"].dropna().isin(["F", "M"]).all(),
    "9 villes au plus":                       clients["ville"].nunique() <= 9,
    "âge entre 18 et 100":                    clients["age"].dropna().between(18, 100).all(),
    "inscription après la naissance":         (clients.dropna(subset=["date_naissance", "date_inscription"])
                                               .eval("date_inscription > date_naissance").all()),
    "téléphone au format +216XXXXXXXX":       clients["telephone"].dropna().str.fullmatch(r"\+216\d{8}").all(),
    "revenu entre 100 et 100 000":            clients["revenu_mensuel"].dropna().between(100, 100_000).all(),
    "transaction_id unique":                  transactions["transaction_id"].is_unique,
    "chaque transaction a un client connu":   transactions["client_id"].isin(clients["client_id"]).all(),
    "montant jamais nul ni manquant":         transactions["amount"].notna().all() and (transactions["amount"] != 0).all(),
    "dépenses négatives, revenus positifs":   ((transactions["category"] == "Revenu") == (transactions["amount"] > 0))
                                              [transactions["category"].notna()].all(),
    "9 catégories au plus":                   transactions["category"].nunique() <= 9,
    "3 moyens de paiement au plus":           transactions["payment_method"].nunique() <= 3,
    "dates dans la période":                  transactions["date"].dropna().between(*PERIODE).all(),
    "aucun doublon":                          not clients.duplicated().any() and not transactions.duplicated().any(),
}
verif = pd.Series(controles, name="OK")
print(verif.to_string())
assert verif.all(), "Un contrôle de qualité a échoué"

# %%
avant_apres = pd.DataFrame({
    "lignes brutes": [len(clients_bruts), len(tx_brutes)],
    "lignes propres": [len(clients), len(transactions)],
    "lignes rejetées": [sum(map(len, rejets["clients"])), sum(map(len, rejets["transactions"]))],
}, index=["clients", "transactions"])
avant_apres["doublons supprimés"] = avant_apres["lignes brutes"] - avant_apres["lignes propres"] - avant_apres["lignes rejetées"]
avant_apres

# %%
print("Valeurs encore manquantes (après nettoyage) :")
pd.concat({"clients": clients.isna().sum(), "transactions": transactions.isna().sum()}).loc[lambda s: s > 0]

# %% [markdown]
# Les valeurs encore manquantes sont **assumées** : on ne les invente pas.
# Pour une analyse donnée, on choisira de les exclure ou de les imputer (par exemple
# le revenu médian par type de compte), en le précisant.
#
# ## Étape 5 : exploration rapide des données propres

# %%
clients[["age", "revenu_mensuel", "nb_enfants"]].describe().round(1)

# %%
depenses = transactions[transactions["amount"] < 0].assign(depense=lambda d: -d["amount"])
par_categorie = depenses.groupby("category")["depense"].sum().sort_values()
par_mois = (depenses.dropna(subset=["date"])
            .assign(mois=lambda d: pd.to_datetime(d["date"]).dt.to_period("M").astype(str))
            .groupby("mois")["depense"].sum())
tx_clients = transactions.merge(clients, on="client_id")
par_compte = (tx_clients[tx_clients["amount"] < 0].groupby(["type_compte", "client_id"])["amount"].sum()
              .abs().groupby("type_compte").median().sort_values())

BLEU, TEXTE, TEXTE_2 = "#257de0", "#191919", "#666666"
plt.rcParams.update({"axes.edgecolor": "#d9d9d9", "axes.labelcolor": TEXTE_2, "xtick.color": TEXTE_2,
                     "ytick.color": TEXTE_2, "axes.titlecolor": TEXTE, "axes.titleweight": "bold",
                     "axes.spines.top": False, "axes.spines.right": False, "font.size": 10})
Path("figures").mkdir(exist_ok=True)

fig, ax = plt.subplots(figsize=(8, 4.2))
ax.barh(par_categorie.index, par_categorie.values / 1000, color=BLEU, height=0.6)
for y, v in enumerate(par_categorie.values / 1000):
    ax.text(v, y, f" {v:,.0f}".replace(",", " "), va="center", color=TEXTE_2, fontsize=9)
ax.set_title("Dépenses totales par catégorie (milliers de TND), janvier-juin 2026", loc="left")
ax.xaxis.grid(True, color="#eeeeee"); ax.set_axisbelow(True); ax.spines["left"].set_visible(False)
fig.tight_layout(); fig.savefig("figures/depenses_par_categorie.png", dpi=150)

fig, ax = plt.subplots(figsize=(8, 3.6))
ax.plot(par_mois.index, par_mois.values / 1000, color=BLEU, linewidth=2, marker="o", markersize=7)
ax.set_title("Dépenses mensuelles (milliers de TND)", loc="left")
ax.set_ylim(0, par_mois.max() / 1000 * 1.15)
ax.yaxis.grid(True, color="#eeeeee"); ax.set_axisbelow(True)
fig.tight_layout(); fig.savefig("figures/depenses_par_mois.png", dpi=150)

fig, ax = plt.subplots(figsize=(8, 3.6))
ax.hist(clients["revenu_mensuel"].dropna(), bins=60, range=(0, 15000), color=BLEU, rwidth=0.9)
ax.set_title("Répartition du revenu mensuel des clients (TND)", loc="left")
ax.set_xlabel("revenu mensuel (TND)"); ax.set_ylabel("clients")
ax.yaxis.grid(True, color="#eeeeee"); ax.set_axisbelow(True)
fig.tight_layout(); fig.savefig("figures/revenus_clients.png", dpi=150)

print("Dépense médiane par client sur 6 mois, selon le type de compte (TND) :")
print(par_compte.round(0).to_string())

# %% [markdown]
# ## Enregistrement des résultats

# %%
clients.to_csv("clients_propres.csv", index=False, encoding="utf-8-sig")
transactions.to_csv("transactions_propres.csv", index=False, encoding="utf-8-sig")
for table in ["clients", "transactions"]:
    pd.concat(rejets[table]).to_csv(f"rejets_{table}.csv", index=False, encoding="utf-8-sig")

j = pd.DataFrame(journal)
with open("journal_nettoyage.md", "w", encoding="utf-8") as f:
    f.write("# Journal de nettoyage\n\n")
    f.write("Généré par `nettoyage.py` / `nettoyage.ipynb`. Une ligne par décision.\n\n")
    f.write(avant_apres.to_markdown() + "\n\n")
    for table in ["clients", "transactions"]:
        f.write(f"## {table}\n\n" + j[j["table"] == table].drop(columns="table").to_markdown(index=False) + "\n\n")
    f.write("## Motifs de rejet\n\n")
    motifs = pd.concat([pd.concat(rejets[x]).assign(table=x) for x in rejets]).groupby(["table", "motif_rejet"]).size()
    f.write(motifs.rename("lignes").to_frame().to_markdown() + "\n")
print("Fichiers écrits : clients_propres.csv, transactions_propres.csv, rejets_*.csv, journal_nettoyage.md, figures/")
