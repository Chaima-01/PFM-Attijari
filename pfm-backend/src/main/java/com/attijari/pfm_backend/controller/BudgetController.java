package com.attijari.pfm_backend.controller;

import com.attijari.pfm_backend.model.Budget;
import com.attijari.pfm_backend.service.BudgetService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    @Autowired
    private BudgetService budgetService;

    @GetMapping
    public List<Budget> getAll() {
        return budgetService.getAllBudgets();
    }

    @GetMapping("/progression/{mois}")
    public List<Map<String, Object>> getProgression(@PathVariable String mois) {
        return budgetService.getBudgetsAvecProgression(mois);
    }

    @PostMapping
    public Budget create(@RequestBody Budget budget) {
        return budgetService.saveBudget(budget);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        budgetService.deleteBudget(id);
    }
}