package com.attijari.pfm_backend.config;

import com.attijari.pfm_backend.model.Budget;
import com.attijari.pfm_backend.model.Objectif;
import com.attijari.pfm_backend.model.Transaction;
import com.attijari.pfm_backend.model.Defi;
import com.attijari.pfm_backend.model.Badge;
import com.attijari.pfm_backend.model.ProfilJoueur;
import com.attijari.pfm_backend.repository.BudgetRepository;
import com.attijari.pfm_backend.repository.ObjectifRepository;
import com.attijari.pfm_backend.repository.TransactionRepository;
import com.attijari.pfm_backend.repository.DefiRepository;
import com.attijari.pfm_backend.repository.BadgeRepository;
import com.attijari.pfm_backend.repository.ProfilJoueurRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataLoader implements CommandLineRunner {

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private BudgetRepository budgetRepository;

    @Autowired
    private ObjectifRepository objectifRepository;

    @Autowired
    private DefiRepository defiRepository;

    @Autowired
    private BadgeRepository badgeRepository;

    @Autowired
    private ProfilJoueurRepository profilRepository;

    @Override
    public void run(String... args) {

        // ── Transactions ──
        if (transactionRepository.count() == 0) {
            transactionRepository.save(new Transaction(null, "Monoprix Lac",       "Alimentation", -45.500, "2026-06-12", "Courses alimentaires"));
            transactionRepository.save(new Transaction(null, "STEG",               "Factures",     -78.200, "2026-06-11", "Facture électricité"));
            transactionRepository.save(new Transaction(null, "Topnet",             "Abonnements",  -50.000, "2026-06-10", "Abonnement internet"));
            transactionRepository.save(new Transaction(null, "Bolt",               "Transport",    -12.000, "2026-06-09", "Course taxi"));
            transactionRepository.save(new Transaction(null, "Géant Mall",         "Alimentation", -62.300, "2026-06-08", "Courses supermarché"));
            transactionRepository.save(new Transaction(null, "Pharmacie Centrale", "Santé",        -18.750, "2026-06-07", "Médicaments"));
            transactionRepository.save(new Transaction(null, "Ooredoo",            "Abonnements",  -35.000, "2026-06-06", "Abonnement mobile"));
            transactionRepository.save(new Transaction(null, "Salaire",            "Revenu",      2500.000, "2026-06-05", "Salaire mensuel"));
            transactionRepository.save(new Transaction(null, "SONEDE",             "Factures",     -32.100, "2026-06-04", "Facture eau"));
            transactionRepository.save(new Transaction(null, "Bolt",               "Transport",     -8.500, "2026-06-03", "Course taxi"));
            System.out.println("✅ Transactions initiales chargées !");
        }

        // ── Budgets ──
        if (budgetRepository.count() == 0) {
            budgetRepository.save(new Budget(null, "Alimentation", 150.0, "2026-06"));
            budgetRepository.save(new Budget(null, "Transport",     50.0, "2026-06"));
            budgetRepository.save(new Budget(null, "Factures",     200.0, "2026-06"));
            budgetRepository.save(new Budget(null, "Abonnements",  100.0, "2026-06"));
            budgetRepository.save(new Budget(null, "Santé",         50.0, "2026-06"));
            System.out.println("✅ Budgets initiaux chargés !");
        }

        // ── Objectifs ──
        if (objectifRepository.count() == 0) {
            objectifRepository.save(new Objectif(null, "Voyage Été",       2000.0,  450.0,  "2026-08-01", "airplane-outline"));
            objectifRepository.save(new Objectif(null, "Fonds urgence",    1000.0,  300.0,  "2026-12-31", "shield-outline"));
            objectifRepository.save(new Objectif(null, "Nouvelle voiture", 15000.0, 2500.0, "2027-06-01", "car-outline"));
            System.out.println("✅ Objectifs initiaux chargés !");
        }

        // ── Défis ──
        if (defiRepository.count() == 0) {
            defiRepository.save(new Defi(null, "Mois économe", "Dépenser moins de 80% du budget total", "trophy-outline", "BUDGET", 100, "EN_COURS", 80.0, 65.0, "2026-06-30"));
            defiRepository.save(new Defi(null, "Épargnant du mois", "Atteindre 500 TND d'épargne", "wallet-outline", "EPARGNE", 150, "EN_COURS", 500.0, 300.0, "2026-06-30"));
            defiRepository.save(new Defi(null, "Zéro fast-food", "Aucune dépense restaurant ce mois", "restaurant-outline", "BUDGET", 200, "EN_COURS", 0.0, 0.0, "2026-06-30"));
            defiRepository.save(new Defi(null, "Streak 7 jours", "7 jours sans dépasser le budget", "flame-outline", "STREAK", 75, "COMPLETE", 7.0, 7.0, "2026-06-07"));
            defiRepository.save(new Defi(null, "Premier objectif", "Créer ton premier objectif d'épargne", "flag-outline", "EPARGNE", 50, "COMPLETE", 1.0, 1.0, "2026-06-01"));
            System.out.println("✅ Défis initiaux chargés !");
        }

        // ── Badges ──
        if (badgeRepository.count() == 0) {
            badgeRepository.save(new Badge(null, "Débutant", "Premier pas dans la gestion financière", "star-outline", "BRONZE", true, "2026-06-01", 0));
            badgeRepository.save(new Badge(null, "Économe", "Dépenser moins de 80% du budget", "leaf-outline", "ARGENT", false, null, 200));
            badgeRepository.save(new Badge(null, "Épargnant", "Atteindre 1000 TND d'épargne", "wallet-outline", "OR", false, null, 500));
            badgeRepository.save(new Badge(null, "Champion", "Compléter 10 défis", "trophy-outline", "PLATINE", false, null, 1000));
            badgeRepository.save(new Badge(null, "Streak Master", "7 jours consécutifs sans dépassement", "flame-outline", "ARGENT", true, "2026-06-07", 200));
            System.out.println("✅ Badges initiaux chargés !");
        }

        // ── Profil joueur ──
        if (profilRepository.count() == 0) {
            profilRepository.save(new ProfilJoueur(null, 125, "BRONZE", 3, 2, 2));
            System.out.println("✅ Profil joueur chargé !");
        }
    }
}