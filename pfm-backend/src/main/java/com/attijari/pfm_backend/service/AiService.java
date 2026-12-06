package com.attijari.pfm_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;
import java.util.*;

@Service
public class AiService {

    private static final String AI_URL = "http://localhost:9000";

    @Autowired
    private RestTemplate restTemplate;

    @Autowired
    private TransactionService transactionService;

    @Autowired
    private BudgetService budgetService;

    // ── Catégorisation ──
    public Map<String, Object> predictCategory(String description) {
        String url = AI_URL + "/predict/category";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        Map<String, String> body = Map.of("description", description);
        HttpEntity<Map<String, String>> request = new HttpEntity<>(body, headers);
        return restTemplate.postForObject(url, request, Map.class);
    }

    // ── Prévision de solde ──
    public Map<String, Object> predictSolde(int jours) {
        String url = AI_URL + "/predict/solde";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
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
        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        return restTemplate.postForObject(url, request, Map.class);
    }

    // ── Score financier ──
    public Map<String, Object> getScore() {
        String url = AI_URL + "/score";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        Double totalDepenses = transactionService.getTotalDepenses();
        Double totalRevenus  = transactionService.getTotalRevenus();
        List<Map<String, Object>> budgets = budgetService.getBudgetsAvecProgression("2026-06");

        Map<String, Object> body = new HashMap<>();
        body.put("totalDepenses",  totalDepenses);
        body.put("totalRevenus",   totalRevenus);
        body.put("budgets",        budgets);
        body.put("objectifs",      List.of());
        body.put("defisCompletes", 2);
        body.put("streak",         3);

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        return restTemplate.postForObject(url, request, Map.class);
    }

    // ── Recommandations ──
    public Map<String, Object> getRecommandations() {
        String url = AI_URL + "/recommandations";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        Double totalDepenses    = transactionService.getTotalDepenses();
        Double totalRevenus     = transactionService.getTotalRevenus();
        Map<String, Double> par = transactionService.getDepensesParCategorie();

        Map<String, Object> body = new HashMap<>();
        body.put("totalDepenses", totalDepenses);
        body.put("totalRevenus",  totalRevenus);
        body.put("parCategorie",  par);
        body.put("budgets",       List.of());
        body.put("objectifs",     List.of());
        body.put("score",         70);

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        return restTemplate.postForObject(url, request, Map.class);
    }

    // ── Chat IA ──
    public Map<String, Object> chat(String message, List<Map<String, String>> history) {
        String url = AI_URL + "/chat";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        Double totalDepenses    = transactionService.getTotalDepenses();
        Double totalRevenus     = transactionService.getTotalRevenus();
        Map<String, Double> par = transactionService.getDepensesParCategorie();

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalDepenses", totalDepenses);
        stats.put("totalRevenus",  totalRevenus);
        stats.put("parCategorie",  par);

        List<Map<String, Object>> transactions = transactionService.getAllTransactions()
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
        body.put("budgets",      List.of());
        body.put("objectifs",    List.of());

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        return restTemplate.postForObject(url, request, Map.class);
    }
}