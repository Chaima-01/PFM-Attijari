package com.attijari.pfm_backend.controller;

import com.attijari.pfm_backend.model.*;
import com.attijari.pfm_backend.service.GamificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/gamification")
public class GamificationController {

    @Autowired
    private GamificationService gamificationService;

    @GetMapping
    public Map<String, Object> getTableauDeBord() {
        return gamificationService.getTableauDeBord();
    }

    @GetMapping("/defis")
    public List<Defi> getDefis() {
        return gamificationService.getDefis();
    }

    @PutMapping("/defis/{id}/completer")
    public Defi completerDefi(@PathVariable Long id) {
        return gamificationService.completerDefi(id);
    }

    @GetMapping("/badges")
    public List<Badge> getBadges() {
        return gamificationService.getBadges();
    }

    @PutMapping("/badges/{id}/obtenir")
    public Badge obtenirBadge(@PathVariable Long id) {
        return gamificationService.obtenirBadge(id);
    }
}