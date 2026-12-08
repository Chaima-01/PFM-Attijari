package com.attijari.pfm_backend.controller;

import com.attijari.pfm_backend.service.AiService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    @Autowired
    private AiService aiService;

    // Catégorisation
    @PostMapping("/category")
    public Map<String, Object> predictCategory(@RequestBody Map<String, String> body) {
        return aiService.predictCategory(body.get("description"));
    }

    // Prévision solde
    @GetMapping("/solde")
    public Map<String, Object> predictSolde(
        @RequestParam(defaultValue = "30") int jours
    ) {
        return aiService.predictSolde(jours);
    }

    // Score financier
    @GetMapping("/score")
    public Map<String, Object> getScore(@RequestParam(required = false) String mois) {
        return aiService.getScore(mois);
    }

    // Recommandations
    @GetMapping("/recommandations")
    public Map<String, Object> getRecommandations(@RequestParam(required = false) String mois) {
        return aiService.getRecommandations(mois);
    }

    // Chat IA
    @PostMapping("/chat")
    public Map<String, Object> chat(@RequestBody Map<String, Object> body) {
        String message = (String) body.get("message");
        @SuppressWarnings("unchecked")
        List<Map<String, String>> history = (List<Map<String, String>>) body.getOrDefault("history", List.of());
        String mois = (String) body.get("mois");
        return aiService.chat(message, history, mois);
    }
}