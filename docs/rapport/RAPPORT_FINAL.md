---
titre: PFM Attijari
sous_titre: Une application de gestion des finances personnelles enrichie par l'intelligence artificielle
module: Rapport - Projet d'Intégration en Intelligence Artificielle
specialite: AI et Data Science
auteur: Chaima Ghazali et Malek Aguir
encadrant: M. Mahdi Selem
lieu: EPI Digital School
etablissement: École Internationale Supérieure Privée Polytechnique de Sousse (EPI Digital School)
annee: Année universitaire 2026/2027
---

# Résumé

Beaucoup de clients bancaires savent combien ils gagnent, mais peu savent vraiment où part leur argent. PFM Attijari est une application de gestion des finances personnelles (PFM, *Personal Finance Management*) pensée pour les clients d'Attijari Bank en Tunisie. Elle regroupe les opérations du client, les classe, suit ses budgets et ses objectifs d'épargne, et l'aide à garder de bonnes habitudes grâce à des défis.

L'intelligence artificielle intervient à trois endroits. Un premier modèle (TF-IDF et régression logistique) devine la catégorie d'une opération à partir de son libellé. Un deuxième modèle (Isolation Forest) repère les dépenses qui sortent des habitudes du client. Enfin, un grand modèle de langage (Llama 3.3 70B) joue le rôle d'un conseiller qui répond avec les vrais chiffres du client.

Le travail suit les étapes classiques d'un projet de science des données : génération d'un jeu de 10 000 clients et 83 500 opérations, nettoyage documenté, analyse exploratoire, modélisation, évaluation, puis déploiement avec FastAPI sur Vercel et une base Supabase. Sur les opérations réelles du jeu de données, le modèle de catégorisation atteint une exactitude de 87 %. Le détecteur de dépenses inhabituelles obtient un score F1 de 0,72, contre 0,32 pour une règle simple fondée sur la médiane.

**Mots-clés :** finances personnelles, classification de texte, détection d'anomalies, Isolation Forest, TF-IDF, LLM, FastAPI.

# Abstract

Many bank customers know how much they earn, but few know where their money actually goes. PFM Attijari is a personal finance management application designed for Attijari Bank customers in Tunisia. It gathers the customer's transactions, categorises them, tracks budgets and savings goals, and encourages good habits through challenges.

Artificial intelligence is used in three places. A first model (TF-IDF with logistic regression) predicts the category of a transaction from its label. A second model (Isolation Forest) flags spending that departs from the customer's usual behaviour. Finally, a large language model (Llama 3.3 70B) acts as an advisor that answers with the customer's real figures.

The work follows the usual steps of a data science project: generation of a dataset of 10,000 customers and 83,500 transactions, documented cleaning, exploratory analysis, modelling, evaluation, and deployment with FastAPI on Vercel backed by a Supabase database. On the dataset's real transactions, the categorisation model reaches 87 % accuracy. The unusual-spending detector achieves an F1 score of 0.72, compared with 0.32 for a simple median-based rule.

**Keywords:** personal finance, text classification, anomaly detection, Isolation Forest, TF-IDF, LLM, FastAPI.

# Table des matières

[[TOC]]

# Introduction générale

Il suffit d'ouvrir un relevé bancaire pour comprendre le problème : une longue liste de libellés courts, souvent en majuscules, parfois incompréhensibles. « TOPNET INTERNET », « AZIZA », « PAIEMENT STEG »… Chaque ligne a un sens, mais l'ensemble ne dit rien de clair sur la façon dont on dépense. Pour savoir si l'on dépense trop en restauration ou si une facture a doublé, il faut faire le travail à la main, et presque personne ne le fait.

Les applications de gestion des finances personnelles existent pour cela. Elles sont courantes en Europe et en Amérique du Nord, beaucoup moins en Tunisie, où les habitudes de paiement, les commerçants et la monnaie sont différents. C'est de ce constat qu'est né PFM Attijari : une application qui transforme l'historique bancaire d'un client en informations utiles, et qui s'appuie sur l'intelligence artificielle là où elle apporte quelque chose de concret.

Nous avons voulu éviter un piège fréquent : ajouter de l'IA partout pour le principe. Le calcul d'un solde ou d'un total par catégorie n'a pas besoin d'apprentissage automatique. En revanche, comprendre un libellé jamais vu, ou décider qu'une dépense est « inhabituelle » pour une personne donnée, sont deux problèmes où des règles écrites à la main montrent vite leurs limites. C'est là que nous avons placé nos modèles.

Ce rapport décrit le cadre du projet (chapitre 1), fait le point sur les travaux existants (chapitre 2), détaille la méthodologie suivie (chapitre 3), puis présente l'implémentation, les résultats et leur discussion (chapitre 4). La conclusion résume ce que nous retenons et propose des pistes pour la suite.

# Chapitre 1 : Cadre du projet

## 1.1 Contexte du projet

Ce projet a été réalisé dans le cadre du Projet d'Intégration en Intelligence Artificielle, à EPI Digital School, dans la spécialité AI et Data Science, sous l'encadrement de M. Mahdi Selem. La consigne était claire : partir d'un problème réel, proposer une solution qui repose vraiment sur l'IA, la développer, l'évaluer et la présenter.

Nous avons choisi le secteur bancaire, et plus précisément la gestion du budget au quotidien. Les banques tunisiennes proposent des applications mobiles pour consulter son compte et faire des virements, mais rarement des outils pour comprendre ses dépenses. Le nom « PFM Attijari » reflète le client visé : un utilisateur d'Attijari Bank qui consulterait cette application à côté de son application bancaire habituelle.

Pour des raisons évidentes de confidentialité, nous n'avons pas eu accès à de vraies données bancaires. Nous avons donc généré un jeu de données fictif, mais réaliste et volontairement « sale », afin de reproduire les difficultés d'un vrai projet : doublons, formats incohérents, valeurs manquantes, montants aberrants.

## 1.2 Objectifs de l'étude

Le projet poursuit quatre objectifs.

1. **Rendre les dépenses lisibles.** Chaque opération doit être rangée dans une catégorie compréhensible (alimentation, transport, santé…), y compris quand le libellé est nouveau.
2. **Alerter sur ce qui sort de l'ordinaire.** Une dépense de 385 DT dans une catégorie où le client dépense d'habitude 19 DT mérite d'être signalée, qu'il s'agisse d'une erreur, d'une fraude ou simplement d'un achat exceptionnel.
3. **Conseiller de façon personnalisée.** Le client doit pouvoir poser une question en langage naturel (« Est-ce que je dépense trop en sorties ? ») et obtenir une réponse fondée sur ses propres chiffres.
4. **Livrer une application utilisable.** Les modèles ne doivent pas rester dans un notebook : ils sont servis par une API, intégrés à une application web et mobile, et chaque client ne voit que ses propres données.

## 1.3 Pourquoi ce projet a sa place en IA et en science des données

Le projet touche à plusieurs branches de l'IA à la fois, ce qui en fait un bon terrain d'intégration.

La catégorisation des opérations est un problème de **classification de texte** (traitement du langage naturel). Les libellés sont courts, bruités et mélangent abréviations, noms propres et chiffres : c'est un cas d'école pour comparer une approche par règles et une approche apprise.

La détection des dépenses inhabituelles est un problème de **détection d'anomalies non supervisée**. Il n'existe pas d'étiquette « fraude » dans les données : le modèle doit apprendre seul ce qui est normal. C'est aussi un sujet d'actualité pour les banques, qui investissent beaucoup dans la détection de fraude.

L'assistant financier repose sur un **grand modèle de langage**, avec une technique simple mais efficace : injecter dans le contexte du modèle les chiffres réels du client, pour éviter qu'il ne réponde dans le vide.

Enfin, tout le travail en amont (nettoyage, analyse exploratoire, segmentation RFM) relève de la **science des données** au sens classique. Sans lui, aucun des modèles n'aurait de données fiables sur lesquelles apprendre.

## 1.4 Structure du rapport

Après ce premier chapitre, le chapitre 2 présente l'état de l'art : les applications PFM existantes et les méthodes publiées pour classer des opérations et détecter des anomalies. Le chapitre 3 décrit notre démarche, de la collecte des données au choix des algorithmes et des métriques. Le chapitre 4 présente l'environnement de travail, les résultats chiffrés et leur discussion critique. La conclusion fait le bilan et ouvre sur les suites possibles.

# Chapitre 2 : État de l'art

## 2.1 Revue de la littérature

**Les applications de gestion des finances personnelles.** L'idée d'agréger ses comptes et de classer automatiquement ses dépenses s'est popularisée avec Mint aux États-Unis à partir de 2007, puis avec Bankin' et Linxo en France. Ces applications partagent un même socle : récupérer les opérations, les catégoriser, afficher des graphiques et des budgets. Mint a d'ailleurs fermé en 2024, ce qui montre que l'agrégation seule ne suffit plus : la valeur se déplace vers le conseil et l'analyse. Les banques ont suivi en intégrant ces fonctions directement dans leurs applications.

**La classification de texte.** La représentation TF-IDF (*term frequency, inverse document frequency*) pondère chaque terme d'un document selon sa fréquence locale et sa rareté dans l'ensemble du corpus (Salton & Buckley, 1988). Associée à un classifieur linéaire comme la régression logistique, elle reste une base solide pour les textes courts : rapide, peu gourmande en données et facile à interpréter (Jurafsky & Martin, 2024). Pour des libellés bancaires remplis d'abréviations et de fautes, découper le texte en **n-grammes de caractères** plutôt qu'en mots rend le modèle plus tolérant aux variantes (« MONOPRIX », « MONOP. », « MONOPRIX LAC 2 »).

**La détection d'anomalies.** Chandola, Banerjee et Kumar (2009) distinguent trois familles : les méthodes supervisées, qui ont besoin d'exemples étiquetés d'anomalies ; les méthodes semi-supervisées, qui n'apprennent que le comportement normal ; et les méthodes non supervisées, qui supposent simplement que les anomalies sont rares et différentes. Dans le domaine de la fraude, Bolton et Hand (2002) soulignent que les étiquettes sont rares, tardives et souvent incomplètes, ce qui rend les approches non supervisées attractives. L'**Isolation Forest** (Liu, Ting & Zhou, 2008) appartient à cette dernière famille. Au lieu de modéliser ce qui est normal, elle cherche ce qui s'isole facilement : en coupant les données au hasard, une observation rare se retrouve seule après très peu de coupures.

**La segmentation de clientèle.** La méthode RFM (récence, fréquence, montant), issue du marketing direct (Hughes, 1994), classe les clients selon la date de leur dernier achat, le nombre de leurs achats et le total dépensé. Elle reste très utilisée parce qu'elle est simple et que ses segments se lisent facilement.

**Les grands modèles de langage.** Les modèles comme Llama 3 (Grattafiori et al., 2024) savent répondre à des questions ouvertes avec un style naturel. Leur principal défaut, dans un contexte financier, est d'inventer des chiffres. La pratique courante consiste à leur fournir le contexte utile dans le message, pour qu'ils s'appuient sur des données réelles.

## 2.2 Travaux antérieurs dans le domaine

Les solutions existantes pour catégoriser les opérations reposent soit sur des **règles** (une table qui associe un commerçant à une catégorie), soit sur des **modèles appris** sur de grands volumes d'opérations déjà étiquetées par les utilisateurs. Les règles sont précises mais ne connaissent que les commerçants qu'on leur a donnés. Les modèles appris généralisent mieux, mais demandent des données que seuls les grands acteurs possèdent.

Pour les alertes, la plupart des applications grand public utilisent des **seuils fixes** : « prévenez-moi si une dépense dépasse 200 DT ». C'est simple, mais le seuil est le même pour tout le monde. 200 DT n'ont pas le même sens dans la catégorie santé que dans la catégorie café, ni pour un étudiant et pour un cadre.

## 2.3 Lacunes identifiées

Trois manques nous ont guidés.

- **Le contexte tunisien est peu couvert.** Les modèles commerciaux sont entraînés sur des commerçants européens ou américains. Ils ne connaissent ni la STEG, ni la SONEDE, ni Aziza, ni les louages.
- **Les alertes ne sont pas personnalisées.** Un seuil fixe ignore les habitudes de chaque client. Une dépense est inhabituelle *par rapport à quelqu'un*, pas dans l'absolu.
- **Les conseils restent génériques.** Beaucoup d'applications affichent des astuces toutes faites (« pensez à épargner 10 % »), sans lien avec la situation réelle de l'utilisateur.

PFM Attijari essaie de répondre à ces trois points, à son échelle : un modèle de catégorisation entraîné sur des libellés tunisiens, un détecteur d'anomalies qui compare chaque dépense aux habitudes du client, et un assistant qui reçoit les chiffres du client avant de répondre.

# Chapitre 3 : Méthodologie

## 3.1 Démarche générale

Nous avons suivi les six étapes classiques d'un projet d'IA, auxquelles nous avons ajouté une étape de nettoyage bien distincte, parce qu'elle a représenté une part importante du travail.

![Figure 1 : workflow méthodologique du projet](../figures/w1_workflow.png)

L'ordre n'a pas été parfaitement linéaire. L'évaluation nous a plusieurs fois renvoyés à la modélisation. Par exemple, la première version du détecteur d'anomalies était trop prudente : elle ne signalait des dépenses que chez 66 clients sur près de 10 000. Nous avons alors revu ses paramètres (section 4.3).

## 3.2 Collecte des données

Faute d'accès à des données bancaires réelles, nous avons écrit un générateur (`data-analysis/generer_donnees.py`). Il produit deux fichiers :

| Fichier | Lignes | Contenu |
|---|---|---|
| `clients_bruts.csv` | 10 275 | 10 000 clients et des doublons volontaires |
| `transactions_brutes.csv` | 83 500 | opérations de janvier à juin 2026 |

Les clients ont un âge, une ville, un type de compte (Courant, Épargne, Premium), un revenu mensuel et une situation familiale. Les opérations ont une date, un commerçant tunisien réel (Monoprix, Aziza, Agil, STEG, Topnet…), une catégorie, un montant, une devise et un moyen de paiement.

Le générateur introduit des défauts de façon délibérée : 37 écritures différentes pour 9 villes, 41 libellés de catégories pour 9 catégories réelles, des dates dans plusieurs formats, des montants en euros, des revenus écrits « 2,5k DT », des doublons sous deux identifiants… L'idée était de nous mettre dans la situation d'un vrai projet, où les données ne sont jamais propres.

Le modèle de catégorisation a, lui, été entraîné sur un second jeu plus simple : 3 000 libellés générés à partir d'environ 90 modèles de libellés bancaires (`pfm-ai/app/data/dataset.py`), avec un peu de bruit ajouté (« TN », « 01 », numéros…).

## 3.3 Prétraitement des données

Le nettoyage (`data-analysis/nettoyage.py`) applique une règle simple : **chaque décision est écrite**. Le script produit un journal (`journal_nettoyage.md`) qui indique, pour chaque étape, ce qui a été fait et combien de lignes ont été touchées. Les lignes rejetées ne disparaissent pas : elles sont rangées dans des fichiers de rejets avec leur motif.

Les principales étapes sont les suivantes.

- **Valeurs manquantes.** « N/A », « null », « - », « ? » ou une case vide deviennent une vraie valeur manquante.
- **Doublons.** Les doublons exacts sont supprimés. Plus subtil : une même personne inscrite sous deux identifiants (même e-mail, même date de naissance) est fusionnée en un seul client, et ses opérations sont rattachées au bon identifiant.
- **Harmonisation du texte.** « tunis », « TUNIS », « Tunis  » et « Tnis » deviennent « Tunis ». Les 41 libellés de catégories sont ramenés à 9.
- **Formats.** Dates unifiées, téléphones au format +216XXXXXXXX, revenus convertis en nombres, montants en euros convertis en dinars (× 3,4).
- **Cohérence.** L'âge est recalculé à partir de la date de naissance. Une catégorie qui contredit le commerçant (Agil classé en « Santé ») est corrigée.
- **Valeurs aberrantes.** Un montant est rejeté s'il dépasse Q3 + 3 × IQR dans sa catégorie (Tukey, 1977). Nous avons pris 3 au lieu du 1,5 habituel pour ne retirer que les valeurs vraiment extrêmes et garder les grosses dépenses légitimes.

| Table | Lignes brutes | Lignes propres | Rejetées | Doublons supprimés |
|---|---|---|---|---|
| clients | 10 275 | 10 002 | 89 | 184 |
| transactions | 83 500 | 77 461 | 2 858 | 3 181 |

Pour les modèles, un dernier prétraitement est appliqué. Les libellés sont mis en minuscules et débarrassés des espaces superflus avant la catégorisation. Les montants sont passés au logarithme avant la détection d'anomalies, parce que leur distribution est très étirée vers la droite.

## 3.4 Algorithmes utilisés

### Catégorisation : TF-IDF et régression logistique

Le libellé est découpé en n-grammes de caractères (1 et 2 caractères, à l'intérieur des mots), pondérés par TF-IDF. Une régression logistique multiclasse (C = 10) apprend ensuite quels morceaux de texte vont avec quelle catégorie. Les deux étapes sont réunies dans un `Pipeline` scikit-learn et sauvegardées dans un seul fichier avec `joblib`. L'API peut ainsi recevoir un libellé brut sans refaire elle-même la vectorisation.

Nous avons préféré ce modèle à un réseau de neurones pour trois raisons : il s'entraîne en quelques secondes, il pèse moins d'un mégaoctet (ce qui compte sur un hébergement sans serveur comme Vercel), et il donne des probabilités par catégorie, que l'application affiche comme indice de confiance.

### Dépenses inhabituelles : Isolation Forest

Chaque dépense est décrite par trois caractéristiques :

1. le montant, en logarithme ;
2. l'écart avec ce que **ce client** dépense d'habitude dans cette catégorie, c'est-à-dire le rapport à sa médiane (s'il a moins de 3 dépenses dans la catégorie, on prend la médiane de tous les clients) ;
3. l'écart avec ce qui est normal pour cette catégorie **chez tous les clients** (un score z).

L'Isolation Forest (100 arbres, `contamination = 0,05`) apprend sur les 72 769 dépenses nettoyées. Une dépense est signalée si le modèle la juge anormale **et** si elle vaut au moins 1,5 fois l'habitude du client. Ce second filtre évite d'alerter sur une dépense rare mais plus petite que d'habitude, qui n'inquiète personne.

### Assistant financier : Llama 3.3 70B

Avant chaque question, l'API construit un message système qui contient les chiffres du mois du client connecté : revenus, dépenses, dépenses par catégorie, budgets et objectifs. Les six derniers messages de la conversation sont ajoutés pour garder le fil. Le modèle est appelé via le service Groq. Sans clé d'API, l'assistant bascule sur des réponses préparées, choisies par mots-clés, pour que l'application reste utilisable.

### Analyse exploratoire et segmentation

L'analyse (`data-analysis/analyse.py`) répond à cinq questions : qui sont les clients, où va l'argent, comment ils paient, s'ils sont tous aussi actifs, et quels segments se dégagent. La segmentation RFM attribue à chaque client une note de 1 à 5 sur la récence, la fréquence et le montant, puis les regroupe en cinq segments (Champions, Fidèles à relancer, Occasionnels récents, Endormis, Intermédiaires).

### Fonctions sans apprentissage

Par honnêteté, deux fonctions de l'application ne sont **pas** de l'IA. Le score financier sur 100 additionne cinq critères selon des règles fixes. La prévision du solde prolonge les moyennes journalières de revenus et de dépenses. Nous les présentons comme telles dans l'application et dans ce rapport.

## 3.5 Méthodes d'évaluation

Un modèle doit être évalué sur des données qu'il n'a pas vues pendant son entraînement. Nous avons appliqué ce principe aux deux modèles, avec des protocoles adaptés à chacun.

**Catégorisation.** Le jeu de 3 000 libellés est séparé en 80 % pour l'entraînement et 20 % pour le test, avec une répartition stratifiée par catégorie. Nous comparons l'exactitude sur l'entraînement et sur le test pour repérer un éventuel surapprentissage. Surtout, nous testons le modèle sur un second jeu, beaucoup plus exigeant : les 62 203 opérations réelles du jeu nettoyé (commerçant et description), qui ne viennent pas du même générateur. Les métriques sont l'exactitude (*accuracy*), la précision, le rappel, le F1 par catégorie et la matrice de confusion.

**Dépenses inhabituelles.** Le jeu de données ne contient aucune étiquette « anomalie ». Nous avons donc construit un protocole par **injection**. Les clients sont séparés en deux groupes : 80 % servent à l'entraînement, 20 % au test. Dans le groupe de test, 2 % des dépenses sont multipliées par un facteur tiré entre 5 et 20 ; ce sont les anomalies connues. On mesure ensuite la précision (parmi les alertes, combien sont de vraies anomalies), le rappel (parmi les anomalies, combien sont détectées) et le F1. Pour situer le modèle, nous le comparons à une règle simple : signaler toute dépense supérieure à trois fois la médiane du client.

Le script `pfm-ai/evaluation/evaluer_modeles.py` refait toute l'évaluation et régénère les graphiques de ce rapport.

# Chapitre 4 : Implémentation

## 4.1 Environnement de travail

| Domaine | Outils |
|---|---|
| Langages | Python 3.13, JavaScript |
| Données et IA | pandas, NumPy, scikit-learn, joblib, matplotlib, Jupyter |
| LLM | Llama 3.3 70B via l'API Groq |
| API | FastAPI, Pydantic, Uvicorn |
| Application | Expo SDK 58, React Native 0.88, React Navigation 7 |
| Base de données | PostgreSQL (Supabase), psycopg |
| Déploiement | Vercel (application web et API), Docker (version de démonstration) |
| Qualité | pytest (12 tests), GitHub Actions, Git |

L'architecture finale est la suivante. Le client utilise l'application dans son navigateur ou sur mobile. L'application appelle une API Python, qui interroge la base Supabase, charge les modèles enregistrés et, pour l'assistant, appelle le LLM.

![Figure 2 : architecture de déploiement](../figures/w2_architecture.png)

La sécurité n'a pas été laissée de côté. Les mots de passe sont hachés (PBKDF2-SHA256 avec sel). La session est un jeton signé (HMAC-SHA256) valable sept jours. Chaque requête à la base filtre sur l'identifiant du client connecté, si bien qu'un client ne peut ni voir ni modifier les données d'un autre. Les 10 000 clients du jeu de données peuvent se connecter, et de nouveaux utilisateurs peuvent créer un compte.

Le déploiement suit le schéma classique de mise en production d'un modèle avec FastAPI : un script entraîne le modèle et le sauvegarde avec `joblib`, puis l'API le recharge et expose une route de prédiction (`POST /predict/category`, `POST /anomalies`). FastAPI génère automatiquement une page de test interactive sur `/docs`.

## 4.2 Résultats

### Ce que disent les données

L'analyse exploratoire a fait ressortir plusieurs constats qui ont orienté la suite du travail.

![Figure 3 : répartition des dépenses par catégorie](../../data-analysis/figures/a4_depenses_par_categorie.png)

Trois catégories représentent à elles seules plus de 70 % des dépenses : le shopping (29 %), l'alimentation (24 %) et la santé (18 %). C'est sur ces catégories qu'un conseil d'économie a le plus d'effet.

![Figure 4 : concentration des dépenses entre clients](../../data-analysis/figures/a8_concentration_depenses.png)

Les dépenses sont très concentrées : 20 % des clients réalisent 64 % du total. Une conséquence pratique : la moyenne est trompeuse dans ce jeu de données, et nous avons comparé des médianes. C'est aussi pour cela que le détecteur d'anomalies compare chaque dépense à la médiane du client plutôt qu'à sa moyenne.

![Figure 5 : segments RFM](../../data-analysis/figures/a9_segments_rfm.png)

La segmentation RFM montre que les Champions (24 % des clients) réalisent 60 % des dépenses, alors que les Endormis (25 %) n'ont presque plus d'activité. Enfin, les comptes Premium gagnent environ trois fois plus que les comptes Courant et Épargne, mais dépensent à peu près autant : leur potentiel d'épargne est important.

### Catégorisation des opérations

| Jeu de test | Opérations | Exactitude | F1 macro |
|---|---|---|---|
| Libellés générés (entraînement) | 2 400 | 1,000 | - |
| Libellés générés (test, 20 %) | 600 | 1,000 | 1,000 |
| Opérations réelles du jeu nettoyé | 62 203 | **0,870** | **0,869** |

Sur le jeu de test classique, le modèle ne se trompe jamais. Ce résultat parfait nous a d'abord fait plaisir, puis il nous a mis la puce à l'oreille. Nous y revenons dans la discussion. Le chiffre qui compte vraiment est le second : **87 % d'opérations bien classées** sur plus de 62 000 opérations que le modèle n'avait jamais vues.

![Figure 6 : matrice de confusion sur les opérations réelles](../figures/m2_confusion_reel.png)

La matrice de confusion montre que cinq catégories sur sept sont reconnues à 100 % : factures, loisirs, revenus, santé et transport. Les erreurs se concentrent sur deux cas précis :

- **un tiers des abonnements part en factures.** Il s'agit presque uniquement de Topnet (3 786 opérations). Le modèle a appris « TOPNET INTERNET » comme une facture, alors que le jeu de données le range dans les abonnements ;
- **un quart de l'alimentation part en loisirs.** Ce sont les opérations Aziza (3 754), une enseigne absente des exemples d'entraînement, et dans une moindre mesure Géant Mall, classé en transport (412).

### Détection des dépenses inhabituelles

| Méthode | Précision | Rappel | F1 | Alertes |
|---|---|---|---|---|
| **Isolation Forest (notre modèle)** | **0,623** | 0,850 | **0,719** | 419 |
| Règle simple : montant > 3 × la médiane | 0,195 | 0,896 | 0,320 | 1 413 |

Le test porte sur 15 383 dépenses de 1 938 clients que le modèle n'a pas vus, dont 307 anomalies injectées. L'Isolation Forest en retrouve 261, soit 85 %. Surtout, il le fait avec trois fois moins de fausses alertes que la règle simple. Sur 419 alertes, 261 sont justes ; la règle, elle, en lève 1 413 pour en trouver à peine plus.

![Figure 7 : matrice de confusion de l'Isolation Forest](../figures/m3_confusion_anomalies.png)

![Figure 8 : distribution des scores d'anomalie](../figures/m4_scores_anomalies.png)

Ce dernier graphique montre bien le fonctionnement du modèle. Les dépenses normales (en gris) ont des scores bas et s'arrêtent presque toutes avant le seuil. Les anomalies injectées (en orange) se regroupent nettement à droite. Les quelques anomalies restées sous le seuil sont celles dont le facteur multiplicateur était faible, appliqué à une dépense déjà petite.

Sur l'ensemble du jeu de données réel, le modèle signale 805 dépenses chez 649 clients. Une dépense signalée vaut en médiane 6,6 fois l'habitude du client. Le calcul prend environ 0,02 seconde par client, ce qui permet de le faire à chaque ouverture de l'écran. Dans l'application, la cliente C05361 voit par exemple apparaître : « Clinique Pasteur, −385,259 DT, 19,9 fois votre dépense habituelle (19,380 DT) ».

## 4.3 Discussion

### Interprétation des résultats

Les deux modèles apportent une valeur réelle, mais pas pour les mêmes raisons.

Le modèle de catégorisation fonctionne bien dès que le commerçant ressemble à ce qu'il a appris. Ses erreurs ne sont pas aléatoires : elles portent sur deux enseignes précises. L'erreur sur Topnet est même discutable, puisqu'un abonnement internet est aussi une facture : c'est un désaccord de convention entre deux jeux de données plus qu'une faute du modèle. L'erreur sur Aziza, en revanche, est une vraie limite : le modèle ne peut pas deviner qu'un nom propre inconnu désigne une épicerie.

Le détecteur d'anomalies, lui, montre l'intérêt d'apprendre plutôt que de fixer un seuil. La règle « trois fois la médiane » trouve presque toutes les anomalies, mais elle noie l'utilisateur sous les alertes : quatre sur cinq sont fausses. Une alerte qui se trompe souvent finit par être ignorée. L'Isolation Forest tient compte de plusieurs choses à la fois, l'habitude du client et la norme de la catégorie, ce qui lui permet de rester silencieux quand une dépense élevée est en fait normale pour la catégorie.

### Analyse critique de la méthodologie

Le score parfait de la catégorisation sur le jeu de test classique ne prouve rien. Les 3 000 libellés sont tirés d'environ 90 modèles : le même libellé, à un suffixe près, se retrouve forcément dans l'entraînement et dans le test. Le modèle reconnaît donc des phrases qu'il a déjà vues. C'est une forme de fuite de données, et c'est précisément pour cela que nous avons ajouté le test sur les opérations réelles. Si nous nous étions arrêtés au premier chiffre, nous aurions annoncé un modèle parfait qui se trompe en réalité sur une opération sur huit.

L'évaluation du détecteur d'anomalies a, elle aussi, ses limites. Les anomalies injectées sont des dépenses multipliées par 5 à 20 : c'est un type d'anomalie facile, qui ressemble à ce que le modèle cherche. Une vraie fraude peut prendre d'autres formes (une série de petits montants, un commerçant inhabituel, une ville différente) que notre modèle ne voit pas, puisqu'il ne regarde que les montants. Les chiffres obtenus sont donc une borne optimiste.

Nous avons en revanche fait attention à séparer l'entraînement et le test **par client** pour l'Isolation Forest, et non par opération. Sinon, le modèle aurait déjà vu les habitudes des clients de test, et le résultat aurait été flatteur.

### Comparaison avec les travaux antérieurs

Par rapport aux règles fixes encore courantes dans les applications grand public, notre détecteur personnalisé réduit nettement le bruit : un F1 de 0,72 contre 0,32 dans notre protocole. Cela rejoint le constat de Bolton et Hand (2002) : en fraude, la difficulté n'est pas de tout détecter, mais de détecter sans submerger.

Pour la catégorisation, les grands acteurs s'appuient sur des millions d'opérations étiquetées par leurs utilisateurs, ce que nous n'avons pas. Notre modèle est plus modeste, mais il est entraîné sur des libellés tunisiens, ce qui répond en partie à la lacune identifiée au chapitre 2. Ses erreurs montrent aussi la limite d'une approche purement textuelle : pour reconnaître Aziza, il faut une connaissance du monde (une liste de commerçants) que le texte du libellé ne contient pas.

### Limites de l'étude

- **Données fictives.** Tous les résultats sont obtenus sur un jeu de données généré. Certaines absences de différence observées dans l'analyse (selon l'âge, le sexe ou la saison) viennent du générateur, qui tire les montants au hasard.
- **Entraînement de la catégorisation sur des exemples générés.** Le modèle ne connaît pas les catégories Restaurants et Shopping, présentes dans les données nettoyées, et il ignore certains commerçants.
- **Anomalies évaluées par injection.** Faute d'étiquettes réelles, nous ne mesurons qu'un type d'anomalie.
- **Prévision du solde.** Elle n'est pas un modèle prédictif mais une projection de moyennes. Elle contient de plus un léger bruit aléatoire, qui la fait varier d'un affichage à l'autre.
- **Dépendance à un service externe.** L'assistant repose sur Groq. Sans clé, il fonctionne en mode dégradé.

# Conclusion

## Principales conclusions

Nous sommes partis d'un problème simple à énoncer : les clients ne savent pas où va leur argent. PFM Attijari y répond par une application complète, utilisable en ligne, où chaque client se connecte et ne voit que ses données.

L'IA y est présente là où elle est utile. Le modèle de catégorisation classe correctement 87 % des opérations réelles qu'il n'avait jamais vues, et ses erreurs sont concentrées sur deux enseignes faciles à corriger. Le détecteur de dépenses inhabituelles retrouve 85 % des anomalies de test avec trois fois moins de fausses alertes qu'une règle fixe. L'assistant répond avec les chiffres réels du client.

Au-delà des chiffres, ce projet nous a appris deux choses. La première est que le nettoyage des données prend du temps, mais que c'est lui qui rend tout le reste possible. La seconde est qu'un bon score peut cacher un mauvais protocole : sans le test sur les opérations réelles, nous aurions présenté un modèle parfait qui ne l'était pas.

## Travaux futurs

- **Réentraîner la catégorisation sur les opérations réelles** (commerçant et description), en ajoutant les catégories Restaurants et Shopping. C'est la correction la plus rapide et celle qui aurait le plus d'effet.
- **Ajouter une table de commerçants connus** devant le modèle, pour les enseignes que le texte seul ne permet pas de reconnaître.
- **Enrichir le détecteur d'anomalies** avec d'autres caractéristiques : commerçant jamais vu, heure, ville, fréquence des opérations sur une journée.
- **Remplacer la prévision du solde** par un vrai modèle de série temporelle, évalué avec la MAE ou le RMSE.
- **Personnaliser les conseils par segment** en utilisant la segmentation RFM ou un clustering K-means.
- **Tester avec de vraies données anonymisées**, en partenariat avec la banque, et recueillir l'avis d'utilisateurs réels.

# Références

Bolton, R. J., & Hand, D. J. (2002). Statistical fraud detection: A review. *Statistical Science, 17*(3), 235-255.

Chandola, V., Banerjee, A., & Kumar, V. (2009). Anomaly detection: A survey. *ACM Computing Surveys, 41*(3), 1-58.

FastAPI. (2025). *FastAPI documentation*. https://fastapi.tiangolo.com

Grattafiori, A., et al. (2024). *The Llama 3 herd of models*. arXiv:2407.21783.

Hughes, A. M. (1994). *Strategic database marketing*. Probus Publishing.

Jurafsky, D., & Martin, J. H. (2024). *Speech and language processing* (3e éd., version préliminaire). Stanford University.

Liu, F. T., Ting, K. M., & Zhou, Z.-H. (2008). Isolation forest. In *Proceedings of the 2008 IEEE International Conference on Data Mining* (pp. 413-422). IEEE.

Pedregosa, F., et al. (2011). Scikit-learn: Machine learning in Python. *Journal of Machine Learning Research, 12*, 2825-2830.

Salton, G., & Buckley, C. (1988). Term-weighting approaches in automatic text retrieval. *Information Processing & Management, 24*(5), 513-523.

Tukey, J. W. (1977). *Exploratory data analysis*. Addison-Wesley.

# Annexes

## Annexe A : entraînement et sauvegarde du modèle de catégorisation

```python
pipeline = Pipeline([
    ("tfidf", TfidfVectorizer(analyzer="char_wb", ngram_range=(1, 2), max_features=5000)),
    ("clf",   LogisticRegression(C=10, max_iter=1000)),
])
pipeline.fit(X_train, y_train)
joblib.dump(pipeline, "models/category_model.pkl")
```

## Annexe B : route FastAPI du détecteur de dépenses inhabituelles

```python
@api.get("/ai/anomalies")
def get_anomalies(client: Client):
    """Dépenses inhabituelles du client connecté (Isolation Forest)."""
    return detect_anomalies(transactions(client))
```

## Annexe C : requête qui limite chaque client à ses données

```sql
SELECT id, date, merchant, category, amount
FROM transactions
WHERE client_id = %s AND date LIKE %s
ORDER BY id;
```

## Annexe D : rapport de classification sur les opérations réelles

| Catégorie | Précision | Rappel | F1 | Opérations |
|---|---|---|---|---|
| Abonnements | 1,000 | 0,669 | 0,802 | 11 540 |
| Alimentation | 1,000 | 0,723 | 0,839 | 15 171 |
| Factures | 0,670 | 0,998 | 0,802 | 7 715 |
| Loisirs | 0,504 | 0,997 | 0,669 | 3 820 |
| Revenu | 1,000 | 0,997 | 0,998 | 4 679 |
| Santé | 1,000 | 0,997 | 0,998 | 7 852 |
| Transport | 0,954 | 1,000 | 0,977 | 11 426 |

## Annexe E : comment reproduire les résultats

```
cd pfm-ai
python -m app.services.categorisation      # entraîne le modèle de catégorisation
python -m app.services.anomalies           # entraîne l'Isolation Forest
python evaluation/evaluer_modeles.py       # métriques et graphiques du rapport
python -m pytest -q                        # 12 tests
uvicorn app.main:app --reload              # API, page de test sur /docs
```

## Annexe F : captures d'écran de l'application

[[CAPTURES]]
