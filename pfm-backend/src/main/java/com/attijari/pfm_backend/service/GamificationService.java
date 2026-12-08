package com.attijari.pfm_backend.service;

import com.attijari.pfm_backend.model.*;
import com.attijari.pfm_backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class GamificationService {

    @Autowired private DefiRepository defiRepository;
    @Autowired private BadgeRepository badgeRepository;
    @Autowired private ProfilJoueurRepository profilRepository;
    @Autowired private TransactionService transactionService;
    @Autowired private BudgetService budgetService;

    public Map<String, Object> getTableauDeBord() {
        Map<String, Object> result = new HashMap<>();

        // Profil joueur
        ProfilJoueur profil = profilRepository.findAll()
            .stream().findFirst()
            .orElse(new ProfilJoueur(null, 0, "BRONZE", 0, 0, 0));

        // Mise à jour automatique des points et niveau
        profil = updateProfil(profil);

        result.put("profil", profil);
        result.put("defis", defiRepository.findAll());
        result.put("badges", badgeRepository.findAll());
        result.put("defisEnCours", defiRepository.findByStatut("EN_COURS").size());
        result.put("defisCompletes", defiRepository.findByStatut("COMPLETE").size());
        result.put("badgesObtenus", badgeRepository.findByObtenu(true).size());

        return result;
    }

    private ProfilJoueur updateProfil(ProfilJoueur profil) {
        // Calcul points depuis les défis complétés
        int points = defiRepository.findByStatut("COMPLETE")
            .stream().mapToInt(Defi::getPointsRecompense).sum();

        // Niveau selon points
        String niveau;
        if (points >= 1000)      niveau = "PLATINE";
        else if (points >= 500)  niveau = "OR";
        else if (points >= 200)  niveau = "ARGENT";
        else                     niveau = "BRONZE";

        profil.setPointsTotal(points);
        profil.setNiveau(niveau);
        profil.setDefisCompletes((int) defiRepository.findByStatut("COMPLETE").size());
        profil.setBadgesObtenus((int) badgeRepository.findByObtenu(true).size());

        if (profil.getId() != null) {
            profilRepository.save(profil);
        }
        return profil;
    }

    public Defi completerDefi(Long id) {
        Defi defi = defiRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Défi non trouvé"));
        defi.setStatut("COMPLETE");
        return defiRepository.save(defi);
    }

    public List<Defi> getDefis() {
        return defiRepository.findAll();
    }

    public List<Badge> getBadges() {
        return badgeRepository.findAll();
    }

    public Badge obtenirBadge(Long id) {
        Badge badge = badgeRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Badge non trouvé"));
        badge.setObtenu(true);
        badge.setDateObtention(java.time.LocalDate.now().toString());
        return badgeRepository.save(badge);
    }
}