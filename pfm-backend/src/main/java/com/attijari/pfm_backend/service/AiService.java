package com.attijari.pfm_backend.service;

import com.attijari.pfm_backend.model.Objectif;
import com.attijari.pfm_backend.model.ProfilJoueur;
import com.attijari.pfm_backend.repository.DefiRepository;
import com.attijari.pfm_backend.repository.ObjectifRepository;
import com.attijari.pfm_backend.repository.ProfilJoueurRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;
import java.util.*;

@Service
public class AiService {

    @Value("${ai.service.url:http://localhost:9000}")
    private String aiUrl;

    @Autowired
    private RestTemplate restTemplate;

    @Autowired
    private TransactionService transactionService;

    @Autowired
    private BudgetService budgetService;

    @Autowired
    private ObjectifRepository objectifRepository;

    @Autowired
    private DefiRepository defiRepository;

    @Autowired
    private ProfilJoueurRepository profilRepository;

    // ── Catégorisation ──
    public Map<String, Object> predictCategory(String description) {
        Map<String, String> body = Map.of("description", description);
        return post("/predict/category", body);
    }

    // ── Prévision de solde (utilise tout l'historique) ──
    public Map<String, Object> predictSolde(int jours) {
        List<Map<String, Object>> transactions = transactionService.getAllTransactions()
            .stream().map(t -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id",          t.getId());
                map.put("merchant",    t.getMerchant());
                map.put("category",    t.getCategory());
                map.put("amount",      t.getAmount());
                map.put("date",        t.getDate());
                map.put("description", t.getDescription() != null ? t.getDescription() : "");
                return map;
            }).toList();
        Map<String, Object> body = Map.of("transactions", transactions, "jours", jours);
        return post("/predict/solde", body);
    }

    // ── Score financier ──
    public Map<String, Object> getScore(String mois) {
        String m = resolveMois(mois);

        Map<String, Object> body = new HashMap<>();
        body.put("totalDepenses",  transactionService.getTotalDepenses(m));
        body.put("totalRevenus",   transactionService.getTotalRevenus(m));
        body.put("budgets",        budgetService.getBudgetsAvecProgression(m));
        body.put("objectifs",      objectifsPourIa());
        body.put("defisCompletes", defiRepository.findByStatut("COMPLETE").size());
        body.put("streak",         getStreak());

        Map<String, Object> result = post("/score", body);
        if (result != null) {
            result.put("mois", m);
        }
        return result;
    }

    // ── Recommandations ──
    public Map<String, Object> getRecommandations(String mois) {
        String m = resolveMois(mois);

        Map<String, Object> body = new HashMap<>();
        body.put("totalDepenses", transactionService.getTotalDepenses(m));
        body.put("totalRevenus",  transactionService.getTotalRevenus(m));
        body.put("parCategorie",  transactionService.getDepensesParCategorie(m));
        body.put("budgets",       budgetService.getBudgetsAvecProgression(m));
        body.put("objectifs",     objectifsPourIa());
        body.put("score",         calculerScore(m));

        return post("/recommandations", body);
    }

    // ── Chat IA ──
    public Map<String, Object> chat(String message, List<Map<String, String>> history, String mois) {
        String m = resolveMois(mois);

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalDepenses", transactionService.getTotalDepenses(m));
        stats.put("totalRevenus",  transactionService.getTotalRevenus(m));
        stats.put("parCategorie",  transactionService.getDepensesParCategorie(m));

        List<Map<String, Object>> transactions = transactionService.getTransactionsDuMois(m)
            .stream().map(t -> {
                Map<String, Object> map = new HashMap<>();
                map.put("merchant", t.getMerchant());
                map.put("amount",   t.getAmount());
                map.put("date",     t.getDate());
                map.put("category", t.getCategory());
                return map;
            }).toList();

        Map<String, Object> body = new HashMap<>();
        body.put("message",      message);
        body.put("history",      history);
        body.put("transactions", transactions);
        body.put("stats",        stats);
        body.put("budgets",      budgetService.getBudgetsAvecProgression(m));
        body.put("objectifs",    objectifsPourIa());

        return post("/chat", body);
    }

    // ── Utilitaires ──

    /** Mois demandé ("YYYY-MM"), sinon le mois de la dernière transaction. */
    private String resolveMois(String mois) {
        return (mois != null && !mois.isBlank()) ? mois : transactionService.getDernierMois();
    }

    private List<Map<String, Object>> objectifsPourIa() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Objectif o : objectifRepository.findAll()) {
            Map<String, Object> map = new HashMap<>();
            map.put("nom",           o.getNom());
            map.put("montantCible",  o.getMontantCible() != null ? o.getMontantCible() : 0.0);
            map.put("montantActuel", o.getMontantActuel() != null ? o.getMontantActuel() : 0.0);
            map.put("dateEcheance",  o.getDateEcheance());
            result.add(map);
        }
        return result;
    }

    private int getStreak() {
        return profilRepository.findAll().stream()
            .findFirst()
            .map(ProfilJoueur::getStreak)
            .filter(Objects::nonNull)
            .orElse(0);
    }

    /** Score réel calculé par le service IA (0 si indisponible). */
    private int calculerScore(String mois) {
        Map<String, Object> score = getScore(mois);
        if (score != null && score.get("score") instanceof Number n) {
            return n.intValue();
        }
        return 0;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> post(String path, Object body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Object> request = new HttpEntity<>(body, headers);
        return restTemplate.postForObject(aiUrl + path, request, Map.class);
    }
}
