package com.attijari.pfm_backend.service;

import com.attijari.pfm_backend.model.Budget;
import com.attijari.pfm_backend.repository.BudgetRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class BudgetService {

    @Autowired
    private BudgetRepository budgetRepository;

    @Autowired
    private TransactionService transactionService;

    public List<Map<String, Object>> getBudgetsAvecProgression(String mois) {
        List<Budget> budgets = budgetRepository.findByMois(mois);
        // Dépenses du mois demandé uniquement (et non de tout l'historique)
        Map<String, Double> depensesParCat = transactionService.getDepensesParCategorie(mois);
        List<Map<String, Object>> result = new ArrayList<>();

        for (Budget b : budgets) {
            double depense = depensesParCat.getOrDefault(b.getCategory(), 0.0);
            double pct = (depense / b.getPlafond()) * 100;
            Map<String, Object> item = new HashMap<>();
            item.put("id",        b.getId());
            item.put("category",  b.getCategory());
            item.put("plafond",   b.getPlafond());
            item.put("depense",   depense);
            item.put("restant",   b.getPlafond() - depense);
            item.put("pct",       Math.min(pct, 100));
            item.put("depasse",   depense > b.getPlafond());
            item.put("mois",      b.getMois());
            result.add(item);
        }
        return result;
    }

    public Budget saveBudget(Budget budget) {
        return budgetRepository.save(budget);
    }

    public void deleteBudget(Long id) {
        budgetRepository.deleteById(id);
    }

    public List<Budget> getAllBudgets() {
        return budgetRepository.findAll();
    }
}