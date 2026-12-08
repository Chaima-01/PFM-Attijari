package com.attijari.pfm_backend.service;

import com.attijari.pfm_backend.model.Transaction;
import com.attijari.pfm_backend.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class InsightService {

	private final TransactionRepository transactionRepository;

	public InsightService(TransactionRepository transactionRepository) {
		this.transactionRepository = transactionRepository;
	}

	public List<Map<String, Object>> generateInsights() {
		List<Transaction> transactions = transactionRepository.findAll();

		double totalDepenses = transactions.stream()
			.map(Transaction::getAmount)
			.filter(amount -> amount != null && amount < 0)
			.mapToDouble(Double::doubleValue)
			.map(Math::abs)
			.sum();

		double totalRevenus = transactions.stream()
			.map(Transaction::getAmount)
			.filter(amount -> amount != null && amount > 0)
			.mapToDouble(Double::doubleValue)
			.sum();

		Map<String, Long> countsByCategory = transactions.stream()
			.filter(transaction -> transaction.getCategory() != null)
			.collect(java.util.stream.Collectors.groupingBy(Transaction::getCategory, java.util.stream.Collectors.counting()));

		Map<String, Object> totalSummary = new HashMap<>();
		totalSummary.put("type", "summary");
		totalSummary.put("transactions", transactions.size());
		totalSummary.put("depenses", totalDepenses);
		totalSummary.put("revenus", totalRevenus);
		totalSummary.put("balance", totalRevenus - totalDepenses);

		Map<String, Object> topCategory = new HashMap<>();
		topCategory.put("type", "top-category");
		countsByCategory.entrySet().stream()
			.max(Comparator.comparingLong(Map.Entry::getValue))
			.ifPresent(entry -> {
				topCategory.put("category", entry.getKey());
				topCategory.put("count", entry.getValue());
			});

		return List.of(totalSummary, topCategory);
	}
}
