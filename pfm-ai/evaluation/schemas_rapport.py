"""Schémas du rapport (workflow et architecture), écrits dans docs/figures/.

    python evaluation/schemas_rapport.py
"""
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

SORTIE = Path(__file__).resolve().parents[2] / "docs" / "figures"
ORANGE, GRIS, TEXTE = "#FF6B00", "#F3F1EE", "#2B2B2B"


def boite(ax, x, y, l, h, titre, sous="", fond=GRIS, bord=ORANGE):
    ax.add_patch(FancyBboxPatch((x, y), l, h, boxstyle="round,pad=0.02,rounding_size=0.08",
                                fc=fond, ec=bord, lw=1.6))
    ax.text(x + l / 2, y + h * (0.64 if sous else 0.5), titre, ha="center", va="center",
            fontsize=10.5, weight="bold", color=TEXTE)
    if sous:
        ax.text(x + l / 2, y + h * 0.3, sous, ha="center", va="center", fontsize=8.3, color="#555")


def fleche(ax, x1, y1, x2, y2):
    ax.annotate("", xy=(x2, y2), xytext=(x1, y1),
                arrowprops=dict(arrowstyle="-|>", color="#777", lw=1.4))


# 1. Workflow méthodologique
etapes = [
    ("1. Cadrage", "problème, utilisateurs"),
    ("2. Données", "génération 10 000 clients\n83 500 opérations"),
    ("3. Nettoyage", "doublons, formats,\nIQR, journal"),
    ("4. Exploration", "EDA, 13 graphiques,\nsegments RFM"),
    ("5. Modélisation", "TF-IDF + rég. logistique\nIsolation Forest"),
    ("6. Évaluation", "accuracy, F1, matrice\nde confusion"),
    ("7. Déploiement", "FastAPI, joblib,\nVercel + Supabase"),
]
fig, ax = plt.subplots(figsize=(13, 3.2))
ax.set_xlim(0, 13); ax.set_ylim(0, 3.2); ax.axis("off")
l, h, pas = 1.62, 1.5, 1.86
for i, (t, s) in enumerate(etapes):
    x = 0.15 + i * pas
    boite(ax, x, 0.9, l, h, t, s)
    if i:
        fleche(ax, x - pas + l + 0.02, 1.65, x - 0.02, 1.65)
ax.annotate("", xy=(0.15 + 4 * pas + l / 2, 0.88), xytext=(0.15 + 5 * pas + l / 2, 0.88),
            arrowprops=dict(arrowstyle="-|>", color=ORANGE, lw=1.3, connectionstyle="arc3,rad=-0.45"))
ax.text(0.15 + 4.5 * pas + l / 2, 0.18, "ajustement des paramètres", ha="center", fontsize=8.5, color=ORANGE)
fig.tight_layout(); fig.savefig(SORTIE / "w1_workflow.png", dpi=150); plt.close(fig)

# 2. Architecture de déploiement
fig, ax = plt.subplots(figsize=(11, 4.2))
ax.set_xlim(0, 11); ax.set_ylim(0, 4.2); ax.axis("off")
boite(ax, 0.2, 1.5, 2.2, 1.2, "Client", "navigateur / mobile", fond="white")
boite(ax, 3.0, 1.5, 2.3, 1.2, "Application", "Expo / React Native\n(web sur Vercel)")
boite(ax, 5.9, 1.5, 2.3, 1.2, "API Python", "FastAPI\n(fonction Vercel)")
boite(ax, 8.8, 2.75, 2.0, 1.05, "Modèles ML", "category_model.pkl\nanomaly_model.pkl", fond="#FFF1E6")
boite(ax, 8.8, 1.55, 2.0, 1.05, "Supabase", "PostgreSQL\n10 002 clients", fond="white")
boite(ax, 8.8, 0.35, 2.0, 1.05, "LLM", "Llama 3.3 70B\n(Groq)", fond="white")
fleche(ax, 2.42, 2.1, 2.98, 2.1); fleche(ax, 5.32, 2.1, 5.88, 2.1)
for y in (3.27, 2.07, 0.87):
    fleche(ax, 8.22, 2.1, 8.78, y)
ax.text(5.6, 3.75, "jeton signé (HMAC) : chaque client ne voit que ses données", ha="center", fontsize=8.5, color="#555")
fig.tight_layout(); fig.savefig(SORTIE / "w2_architecture.png", dpi=150); plt.close(fig)
print("ok")
