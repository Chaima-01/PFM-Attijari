package com.attijari.pfm_backend.controller;

import com.attijari.pfm_backend.model.Transaction;
import com.attijari.pfm_backend.service.TransactionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    @Autowired
    private TransactionService transactionService;

    @GetMapping
    public List<Transaction> getAll() {
        return transactionService.getAllTransactions();
    }

    @GetMapping("/category/{category}")
    public List<Transaction> getByCategory(@PathVariable String category) {
        return transactionService.getByCategory(category);
    }

    @GetMapping("/search")
    public List<Transaction> search(@RequestParam String merchant) {
        return transactionService.searchByMerchant(merchant);
    }

    @GetMapping("/depenses")
    public List<Transaction> getDepenses() {
        return transactionService.getDepenses();
    }

    @GetMapping("/revenus")
    public List<Transaction> getRevenus() {
        return transactionService.getRevenus();
    }

    @GetMapping("/stats")
    public Map<String, Object> getStats(@RequestParam(required = false) String mois) {
        if (mois == null || mois.isBlank()) {
            return Map.of(
                "totalDepenses", transactionService.getTotalDepenses(),
                "totalRevenus",  transactionService.getTotalRevenus(),
                "parCategorie",  transactionService.getDepensesParCategorie()
            );
        }
        return Map.of(
            "mois",          mois,
            "totalDepenses", transactionService.getTotalDepenses(mois),
            "totalRevenus",  transactionService.getTotalRevenus(mois),
            "parCategorie",  transactionService.getDepensesParCategorie(mois)
        );
    }

    @PostMapping
    public Transaction create(@RequestBody Transaction transaction) {
        return transactionService.save(transaction);
    }
}