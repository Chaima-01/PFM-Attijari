# Prompt — Présentation du projet PFM Attijari

> À copier dans une IA (Claude, ChatGPT…) pour qu'elle comprenne le projet et puisse
> l'expliquer, le présenter ou aider à le faire évoluer.

---

Voici mon projet de stage. Lis cette description, puis explique-moi le projet simplement.

## En une phrase

**PFM Attijari** est une application mobile et web de **gestion de finances personnelles**
(PFM = *Personal Finance Management*) pour les clients d'**Attijari Bank Tunisie**. Elle aide
le client à **comprendre où va son argent, à respecter un budget, à épargner**, avec l'aide
d'une **intelligence artificielle**. La monnaie est le dinar tunisien (DT).

## Ce que l'application permet de faire

1. **Voir son compte** : solde disponible, total des dépenses du mois, taux de dépense
   (« Bien maîtrisé », « Attention »…) et dernières transactions.
2. **Ajouter une transaction** (dépense ou revenu). Quand on tape le nom du marchand
   (ex. « Monoprix », « STEG »), **l'IA propose la catégorie automatiquement**
   (Alimentation, Factures…).
3. **Analyser ses dépenses** : tableau de bord par mois avec dépenses, revenus, épargne
   et détail par catégorie.
4. **Chercher une transaction** par nom de marchand.
5. **Fixer des budgets** : un plafond par catégorie et par mois. L'application montre ce
   qui est dépensé, ce qui reste, et signale les dépassements.
6. **Créer des objectifs d'épargne** (ex. « Voyage », « Voiture ») avec un montant cible,
   une date limite, et des versements pour suivre la progression.
7. **Obtenir un score financier sur 100**, calculé sur 5 critères : taux de dépense,
   respect des budgets, progression de l'épargne, défis complétés, régularité. Avec des
   conseils pour l'améliorer.
8. **Voir une prévision de solde** à 7, 15 et 30 jours.
9. **Recevoir des recommandations** personnalisées pour mieux gérer son argent.
10. **Discuter avec un assistant IA** (« Attijari AI ») : « Combien ai-je dépensé ce mois ? »,
    « Puis-je me permettre cet achat ? »…
11. **Gamification** : défis à relever, points, niveaux (Bronze, Argent, Or, Platine) et badges,
    pour rendre la bonne gestion motivante.

## Comment c'est construit

| Partie | Technologie | Rôle |
|---|---|---|
| Frontend | Expo / React Native | L'interface : 5 onglets (Accueil, Analyses, Transactions, Budget, IA) + Chat et Défis. Fonctionne sur le web, Android et iOS. |
| Backend | Spring Boot (Java) en local ; FastAPI (Python) en ligne | L'API REST `/api/...` : transactions, budgets, objectifs, gamification, IA. |
| IA | Python : scikit-learn + LLM Groq | Catégorisation automatique (modèle entraîné TF-IDF + régression logistique), score, prévision de solde, recommandations et chat. Si le LLM n'est pas disponible, des règles simples prennent le relais. |
| Base de données | PostgreSQL | 6 tables : transactions, budgets, objectifs, défis, badges, profil du joueur. |
| Déploiement | Vercel + Supabase | Le site et l'API sont sur Vercel, la base de données sur Supabase. En local, tout tourne avec Docker Compose. |

Site en ligne : https://pfm-attijari.vercel.app

## Partie analyse de données (en plus)

Le projet contient aussi un travail d'**analyse de données** sur un jeu de 10 000 clients et
leurs transactions :
- **Nettoyage** des données « sales » (doublons, valeurs manquantes, formats incohérents,
  valeurs aberrantes) étape par étape, avec un journal des corrections.
- **Analyse** des données propres avec des graphiques : répartition des dépenses,
  segmentation des clients (RFM), courbe de Lorenz (concentration des dépenses), différence
  entre moyenne et médiane.

## Ce que j'attends de toi

Explique-moi ce projet **simplement**, comme à quelqu'un qui ne connaît pas l'informatique :
1. Le problème qu'il résout et pour qui.
2. Ce que l'utilisateur peut faire, avec un exemple concret d'une journée d'utilisation.
3. Le rôle de chaque partie (frontend, backend, IA, base de données) avec une image simple.
4. Ce qui le rend intéressant pour une banque.
5. Trois idées pour l'améliorer.
