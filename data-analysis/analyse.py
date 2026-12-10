# %% [markdown]
# # Analyse des données propres : clients et transactions
#
# Ce notebook part des fichiers produits par `nettoyage.ipynb`
# (`clients_propres.csv`, `transactions_propres.csv`) et répond à cinq questions :
#
# 1. **Qui sont les clients ?** (âge, ville, revenu)
# 2. **Où va l'argent ?** (catégories, commerçants, évolution mensuelle)
# 3. **Comment les clients paient-ils ?**
# 4. **Les clients sont-ils tous aussi actifs ?** (concentration des dépenses)
# 5. **Quels segments de clients ?** (méthode RFM)
#
# > **À garder en tête** : les données sont **fictives**. Le générateur tire les montants,
# > les commerçants et les moyens de paiement au hasard, sans lien avec l'âge, la ville ou
# > le revenu. Quand un graphique ne montre « aucune différence », c'est une conclusion
# > correcte **pour ces données**, pas une vérité sur de vrais clients.

# %%
import sys
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

if "ipykernel" not in sys.modules:
    import matplotlib
    matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

pd.set_option("display.width", 160)

clients = pd.read_csv("clients_propres.csv", parse_dates=["date_naissance", "date_inscription"])
tx = pd.read_csv("transactions_propres.csv", parse_dates=["date"])
tx["mois"] = tx["date"].dt.to_period("M").astype("string")
depenses = tx[tx["amount"] < 0].assign(depense=lambda d: -d["amount"])

print(f"{len(clients):,} clients, {len(tx):,} transactions dont {len(depenses):,} dépenses".replace(",", " "))
print(f"Dépenses totales : {depenses['depense'].sum():,.0f} TND".replace(",", " "))

# %% [markdown]
# ### Style des graphiques
#
# Palette catégorielle validée (daltonisme compris) : au plus 3 séries par graphique,
# toujours dans le même ordre. Une seule série = bleu. Le texte reste gris foncé.

# %%
BLEU, ORANGE, VERT_EAU = "#257de0", "#f47230", "#00b894"
SERIES = [BLEU, ORANGE, VERT_EAU]
TEXTE, TEXTE_2, GRILLE = "#191919", "#666666", "#eeeeee"
plt.rcParams.update({
    "axes.edgecolor": "#d9d9d9", "axes.labelcolor": TEXTE_2, "xtick.color": TEXTE_2,
    "ytick.color": TEXTE_2, "axes.titlecolor": TEXTE, "axes.titleweight": "bold",
    "axes.titlesize": 12, "axes.titlelocation": "left", "axes.spines.top": False,
    "axes.spines.right": False, "font.size": 10, "legend.frameon": False,
})
FIG = Path("figures")
FIG.mkdir(exist_ok=True)


def fmt(x, dec=0):
    return f"{x:,.{dec}f}".replace(",", " ")


def finir(fig, ax, nom, grille="x"):
    getattr(ax, f"{grille}axis").grid(True, color=GRILLE)
    ax.set_axisbelow(True)
    fig.tight_layout()
    fig.savefig(FIG / f"{nom}.png", dpi=150)


def barres_h(serie, titre, nom, etiquette=lambda v: fmt(v), xlabel=None, hauteur=None):
    """Barres horizontales, une seule série, valeurs écrites au bout des barres."""
    fig, ax = plt.subplots(figsize=(8, hauteur or 0.42 * len(serie) + 1.2))
    ax.barh(serie.index.astype(str), serie.values, color=BLEU, height=0.62)
    for y, v in enumerate(serie.values):
        ax.text(v, y, " " + etiquette(v), va="center", color=TEXTE_2, fontsize=9)
    ax.set_title(titre)
    ax.spines["left"].set_visible(False)
    ax.tick_params(axis="y", length=0)
    ax.set_xlim(0, serie.max() * 1.15)
    if xlabel:
        ax.set_xlabel(xlabel)
    finir(fig, ax, nom)
    return fig, ax


# %% [markdown]
# ## 1. Qui sont les clients ?

# %%
profil = pd.Series({
    "Âge médian": f"{clients['age'].median():.0f} ans",
    "Part de femmes": f"{(clients['sexe'] == 'F').mean() / clients['sexe'].notna().mean():.0%}",
    "Revenu mensuel médian": f"{fmt(clients['revenu_mensuel'].median())} TND",
    "Clients mariés": f"{(clients['situation_familiale'] == 'Marié(e)').mean() / clients['situation_familiale'].notna().mean():.0%}",
    "Ancienneté médiane": f"{((pd.Timestamp('2026-07-01') - clients['date_inscription']).dt.days / 365).median():.1f} ans",
}, name="valeur")
profil.to_frame()

# %%
fig, ax = plt.subplots(figsize=(8, 3.6))
ax.hist(clients["age"].dropna(), bins=range(18, 82, 2), color=BLEU, rwidth=0.88)
ax.axvline(clients["age"].median(), color=TEXTE_2, linewidth=1, linestyle="--")
ax.text(clients["age"].median(), ax.get_ylim()[1] * 0.95, f"  médiane {clients['age'].median():.0f} ans",
        color=TEXTE_2, fontsize=9, va="top")
ax.set_title("Âge des clients")
ax.set_xlabel("âge (ans)"); ax.set_ylabel("clients")
finir(fig, ax, "a1_age_clients", grille="y")

# %%
par_ville = clients["ville"].value_counts().sort_values()
barres_h(par_ville, "Nombre de clients par ville", "a2_clients_par_ville",
         etiquette=lambda v: f"{fmt(v)} ({v / par_ville.sum():.0%})");

# %%
ordre_comptes = ["Courant", "Épargne", "Premium"]
revenus = [clients.loc[clients["type_compte"] == t, "revenu_mensuel"].dropna() for t in ordre_comptes]
fig, ax = plt.subplots(figsize=(8, 3.4))
bp = ax.boxplot(revenus, vert=False, tick_labels=ordre_comptes, widths=0.5, showfliers=False,
                patch_artist=True, medianprops={"color": TEXTE, "linewidth": 2})
for boite in bp["boxes"]:
    boite.set(facecolor="#cce3fd", edgecolor=BLEU)
for i, r in enumerate(revenus, start=1):
    ax.text(r.median(), i + 0.33, f"médiane {fmt(r.median())} TND", ha="center", color=TEXTE_2, fontsize=9)
ax.set_title("Revenu mensuel selon le type de compte (TND)")
ax.set_xlabel("revenu mensuel (TND) — boîte = 50 % central des clients, valeurs extrêmes masquées")
finir(fig, ax, "a3_revenu_par_compte")

# %% [markdown]
# **Lecture** : les clients ont surtout entre 25 et 75 ans, Tunis concentre près d'un tiers
# d'entre eux, et les comptes **Premium** ont un revenu environ trois fois plus élevé que
# les comptes Courant ou Épargne.
#
# ## 2. Où va l'argent ?

# %%
par_cat = depenses.groupby("category")["depense"].sum().sort_values()
barres_h(par_cat / 1000, "Dépenses par catégorie, janvier-juin 2026 (milliers de TND)", "a4_depenses_par_categorie",
         etiquette=lambda v: f"{fmt(v)}  ({v * 1000 / par_cat.sum():.0%})");

# %%
panier = depenses.groupby("category")["depense"].agg(transactions="count", panier_moyen="mean", total="sum")
panier["part"] = panier["total"] / panier["total"].sum()
panier.sort_values("total", ascending=False).style.format(
    {"transactions": "{:,.0f}", "panier_moyen": "{:,.1f} TND", "total": "{:,.0f} TND", "part": "{:.1%}"})

# %%
top_commercants = depenses.groupby("merchant")["depense"].sum().nlargest(10).sort_values()
barres_h(top_commercants / 1000, "Les 10 commerçants où les clients dépensent le plus (milliers de TND)",
         "a5_top_commercants");

# %%
mensuel = (depenses.dropna(subset=["mois"]).groupby(["mois", "category"])["depense"].sum().unstack())
top3 = mensuel.sum().nlargest(3).index.tolist()
fig, ax = plt.subplots(figsize=(8, 3.8))
for couleur, cat in zip(SERIES, top3):
    ax.plot(mensuel.index, mensuel[cat] / 1000, color=couleur, linewidth=2, marker="o", markersize=8,
            markeredgecolor="white", markeredgewidth=2, label=cat)
    ax.text(len(mensuel) - 0.85, mensuel[cat].iloc[-1] / 1000, cat, color=TEXTE, va="center", fontsize=9)
ax.set_xlim(-0.3, len(mensuel) + 0.6)
ax.set_ylim(0, mensuel[top3].max().max() / 1000 * 1.2)
ax.set_title("Dépenses mensuelles des 3 premières catégories (milliers de TND)")
ax.legend(loc="lower left", ncol=3)
finir(fig, ax, "a6_mensuel_top3", grille="y")

# %% [markdown]
# **Lecture** : Shopping, Alimentation et Santé représentent à elles trois environ
# **70 %** des dépenses. Le Shopping arrive en tête **en montant** alors que l'Alimentation
# arrive en tête **en nombre de transactions** : le panier moyen du Shopping est bien plus
# élevé. Les dépenses sont **stables d'un mois à l'autre** : aucune saisonnalité visible.
#
# ## 3. Comment les clients paient-ils ?

# %%
tranches = pd.cut(depenses["depense"], [0, 20, 50, 100, 200, np.inf],
                  labels=["< 20", "20-50", "50-100", "100-200", "> 200"])
paiement = pd.crosstab(tranches, depenses["payment_method"], normalize="index")[["Carte", "Espèces", "Virement"]]
fig, ax = plt.subplots(figsize=(8, 3.6))
gauche = np.zeros(len(paiement))
for couleur, mode in zip(SERIES, paiement.columns):
    ax.barh(paiement.index.astype(str), paiement[mode], left=gauche, color=couleur, height=0.62,
            edgecolor="white", linewidth=2, label=mode)
    for y, (g, v) in enumerate(zip(gauche, paiement[mode])):
        ax.text(g + v / 2, y, f"{v:.0%}", ha="center", va="center", color="white", fontsize=9, fontweight="bold")
    gauche += paiement[mode].values
ax.xaxis.set_major_formatter(mtick.PercentFormatter(1))
ax.set_title("Moyen de paiement selon le montant de la dépense (TND)")
ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.12), ncol=3)
ax.spines["left"].set_visible(False); ax.tick_params(axis="y", length=0)
finir(fig, ax, "a7_paiement_par_montant")

# %% [markdown]
# **Lecture** : chaque moyen de paiement représente environ un tiers des dépenses,
# **quel que soit le montant**. Dans de vraies données, on attendrait plus d'espèces pour
# les petits montants et plus de cartes et virements pour les gros : ici, le générateur
# tire le moyen de paiement au hasard.
#
# ## 4. Les clients sont-ils tous aussi actifs ?

# %%
par_client = (depenses.groupby("client_id")["depense"].agg(nb="count", total="sum")
              .reindex(clients["client_id"], fill_value=0))
inactifs = (par_client["nb"] == 0).sum()
tri = par_client["total"].sort_values(ascending=False)
part_cumulee = tri.cumsum() / tri.sum()
top20 = part_cumulee.iloc[int(len(tri) * 0.2) - 1]
top1 = part_cumulee.iloc[int(len(tri) * 0.01) - 1]
print(f"Clients sans aucune dépense : {inactifs} ({inactifs / len(clients):.1%})")
print(f"Nombre médian de dépenses par client : {par_client['nb'].median():.0f}")
print(f"Les 20 % de clients qui dépensent le plus = {top20:.0%} des dépenses")
print(f"Les 1 % de clients qui dépensent le plus  = {top1:.0%} des dépenses")

# %%
fig, ax = plt.subplots(figsize=(8, 4))
x = np.arange(1, len(tri) + 1) / len(tri)
ax.plot(x, part_cumulee.values, color=BLEU, linewidth=2)
ax.plot([0, 1], [0, 1], color=TEXTE_2, linewidth=1, linestyle="--")
ax.text(0.66, 0.50, "répartition parfaitement égale", color=TEXTE_2, fontsize=9, rotation=27)
ax.scatter([0.2], [top20], s=64, color=BLEU, edgecolor="white", linewidth=2, zorder=3)
ax.annotate(f"20 % des clients → {top20:.0%} des dépenses", (0.2, top20), xytext=(0.03, 0.9),
            color=TEXTE, fontsize=9, arrowprops={"arrowstyle": "-", "color": TEXTE_2})
ax.xaxis.set_major_formatter(mtick.PercentFormatter(1)); ax.yaxis.set_major_formatter(mtick.PercentFormatter(1))
ax.set_xlabel("part des clients (du plus dépensier au moins dépensier)")
ax.set_ylabel("part cumulée des dépenses")
ax.set_title("Concentration des dépenses : une minorité de clients pèse lourd")
ax.set_xlim(0, 1); ax.set_ylim(0, 1.02)
finir(fig, ax, "a8_concentration_depenses", grille="y")

# %% [markdown]
# **Lecture** : les dépenses sont **très concentrées**. Une petite part des clients fait
# l'essentiel du volume, tandis que beaucoup de clients n'ont que quelques transactions sur
# six mois, et environ 3 % n'en ont aucune.
#
# ## 5. Segmentation RFM
#
# Méthode classique en marketing bancaire. Pour chaque client, sur janvier-juin 2026 :
# - **R**écence : nombre de jours depuis sa dernière dépense (au 1er juillet 2026) ;
# - **F**réquence : nombre de dépenses ;
# - **M**ontant : total dépensé.
#
# Chaque critère reçoit une note de 1 à 5 (quintiles), puis on regroupe en segments.

# %%
REF = pd.Timestamp("2026-07-01")
rfm = (depenses.dropna(subset=["date"]).groupby("client_id")
       .agg(recence=("date", lambda d: (REF - d.max()).days), frequence=("depense", "count"), montant=("depense", "sum")))
note = lambda s, inverse=False: pd.qcut(s.rank(method="first", ascending=not inverse), 5, labels=[1, 2, 3, 4, 5]).astype(int)
rfm["R"] = note(rfm["recence"], inverse=True)
rfm["F"] = note(rfm["frequence"])
rfm["M"] = note(rfm["montant"])


def segment(r):
    if r.R >= 4 and r.F >= 4:
        return "Champions"
    if r.F >= 4:
        return "Fidèles à relancer"
    if r.R >= 4 and r.F <= 2:
        return "Occasionnels récents"
    if r.R <= 2 and r.F <= 2:
        return "Endormis"
    return "Intermédiaires"


rfm["segment"] = rfm.apply(segment, axis=1)
segments = rfm.groupby("segment").agg(clients=("R", "size"), depense_totale=("montant", "sum"),
                                       depense_moyenne=("montant", "mean"), recence_moyenne=("recence", "mean"))
segments["part_clients"] = segments["clients"] / segments["clients"].sum()
segments["part_depenses"] = segments["depense_totale"] / segments["depense_totale"].sum()
segments = segments.sort_values("part_depenses", ascending=False)
segments.style.format({"clients": "{:,.0f}", "depense_totale": "{:,.0f} TND", "depense_moyenne": "{:,.0f} TND",
                       "recence_moyenne": "{:.0f} j", "part_clients": "{:.0%}", "part_depenses": "{:.0%}"})

# %%
s = segments.iloc[::-1]
fig, ax = plt.subplots(figsize=(8, 3.8))
y = np.arange(len(s))
ax.barh(y + 0.18, s["part_clients"], height=0.34, color=BLEU, label="part des clients", edgecolor="white", linewidth=2)
ax.barh(y - 0.18, s["part_depenses"], height=0.34, color=ORANGE, label="part des dépenses", edgecolor="white", linewidth=2)
for i, (pc, pd_) in enumerate(zip(s["part_clients"], s["part_depenses"])):
    ax.text(pc, i + 0.18, f" {pc:.0%}", va="center", color=TEXTE_2, fontsize=9)
    ax.text(pd_, i - 0.18, f" {pd_:.0%}", va="center", color=TEXTE_2, fontsize=9)
ax.set_yticks(y, s.index)
ax.xaxis.set_major_formatter(mtick.PercentFormatter(1))
ax.set_xlim(0, max(s["part_clients"].max(), s["part_depenses"].max()) * 1.18)
ax.set_title("Segments RFM : poids en clients et en dépenses")
ax.legend(loc="lower right")
ax.spines["left"].set_visible(False); ax.tick_params(axis="y", length=0)
finir(fig, ax, "a9_segments_rfm")

# %% [markdown]
# ## 6. Dépenses et profil du client

# %%
pc = par_client.join(clients.set_index("client_id")[["age", "revenu_mensuel", "type_compte", "sexe", "ville"]])
pc["tranche_age"] = pd.cut(pc["age"], [17, 30, 45, 60, 101], labels=["18-30", "31-45", "46-60", "61+"])
pc["poids_revenu"] = pc["total"] / (pc["revenu_mensuel"] * 6)     # dépenses sur 6 mois / revenu sur 6 mois
croisements = pd.concat([pc.groupby(g, observed=True)["total"].agg(moyenne="mean", mediane="median", clients="size")
                         .rename(index=lambda v: f"{nom} : {v}")
                         for g, nom in [("tranche_age", "âge"), ("sexe", "sexe"), ("type_compte", "compte")]])
croisements.round(0)

# %%
poids = [pc.loc[pc["type_compte"] == t, "poids_revenu"].dropna() for t in ordre_comptes]
fig, ax = plt.subplots(figsize=(8, 3.2))
bp = ax.boxplot(poids, vert=False, tick_labels=ordre_comptes, widths=0.5, showfliers=False,
                patch_artist=True, medianprops={"color": TEXTE, "linewidth": 2})
for boite in bp["boxes"]:
    boite.set(facecolor="#cce3fd", edgecolor=BLEU)
for i, p in enumerate(poids, start=1):
    ax.text(p.median(), i + 0.33, f"médiane {p.median():.1%}", ha="center", color=TEXTE_2, fontsize=9)
ax.xaxis.set_major_formatter(mtick.PercentFormatter(1, decimals=0))
ax.set_title("Part du revenu consacrée aux dépenses par carte, espèces ou virement")
ax.set_xlabel("dépenses sur 6 mois ÷ revenu déclaré sur 6 mois")
finir(fig, ax, "a10_poids_depenses_revenu")

# %% [markdown]
# **Lecture** : attention au piège de la moyenne. Les hommes semblent dépenser plus que les
# femmes en **moyenne** (environ 680 contre 560 TND), mais les **médianes** sont presque
# identiques (environ 340 contre 330 TND). L'écart de moyenne vient de quelques très gros
# clients (partie 4) : avec des dépenses aussi concentrées, **il faut comparer les médianes**.
# Une fois ce piège évité, la dépense par client est la même quel que soit l'âge, le sexe
# ou le type de compte.
#
# Comme les comptes Premium gagnent environ trois fois plus, leurs dépenses pèsent une part
# bien plus faible de leur revenu (environ 1 % contre 3 %).
#
# Ces dépenses ne représentent qu'une petite part du revenu déclaré : les transactions
# enregistrées ne couvrent donc qu'une partie de la vie financière des clients (loyer, crédits
# ou épargne n'apparaissent pas).
#
# ## Conclusions
#
# **Ce que disent les données :**
# 1. **Trois catégories font 70 % des dépenses** : Shopping (28 %), Alimentation (24 %), Santé (18 %).
#    Le Shopping domine en montant grâce à un panier moyen de 232 TND ; l'Alimentation domine
#    en nombre de transactions (panier moyen de 99 TND).
# 2. **Les dépenses sont très concentrées** : 20 % des clients font 64 % des dépenses, et 1 %
#    des clients en font 24 %.
# 3. **Segments RFM** : les « Champions » (24 % des clients) font 60 % des dépenses et sont à
#    fidéliser. Les « Endormis » (25 % des clients, 7 % des dépenses, dernière dépense il y a
#    3 mois en moyenne) sont la cible d'une campagne de réactivation. 312 clients (3 %) n'ont
#    aucune dépense.
# 4. **Les comptes Premium dépensent autant que les autres** alors qu'ils gagnent trois fois plus :
#    ils ont un fort potentiel d'épargne ou de placement.
# 5. **Méthode** : avec des dépenses aussi concentrées, la moyenne trompe ; on compare des médianes.
# 6. **Aucune saisonnalité**, et aucune différence selon l'âge, le sexe ou le moyen de paiement.
#
# **Limites :**
# - Données fictives : les points 4 et 6 viennent de la façon dont le générateur tire les données
#   au hasard. Sur de vraies données, ce sont précisément ces croisements qui seraient intéressants.
# - Six mois seulement : impossible de mesurer une vraie saisonnalité annuelle.
# - Les valeurs manquantes (revenu, âge…) sont exclues des calculs qui en ont besoin, sans imputation.
