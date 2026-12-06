package com.attijari.pfm_backend.service;

import com.attijari.pfm_backend.model.Transaction;
import com.attijari.pfm_backend.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class TransactionService {

	private final TransactionRepository transactionRepository;

	public TransactionService(TransactionRepository transactionRepository) {
		this.transactionRepository = transactionRepository;
	}

	public List<Transaction> getAllTransactions() {
		return transactionRepository.findAll();
	}

	public List<Transaction> getByCategory(String category) {
		return transactionRepository.findByCategory(category);
	}

	public List<Transaction> searchByMerchant(String merchant) {
		return transactionRepository.findByMerchantContainingIgnoreCase(merchant);
	}

	public List<Transaction> getDepenses() {
		return transactionRepository.findByAmountLessThan(0.0);
	}

	public List<Transaction> getRevenus() {
		return transactionRepository.findByAmountGreaterThan(0.0);
	}

	public Double getTotalDepenses() {
		return transactionRepository.findByAmountLessThan(0.0).stream()
			.map(Transaction::getAmount)
			.mapToDouble(Double::doubleValue)
			.map(Math::abs)
			.sum();
	}

	public Double getTotalRevenus() {
		return transactionRepository.findByAmountGreaterThan(0.0).stream()
			.map(Transaction::getAmount)
			.mapToDouble(Double::doubleValue)
			.sum();
	}

	public Map<String, Double> getDepensesParCategorie() {
		return transactionRepository.findByAmountLessThan(0.0).stream()
			.collect(java.util.stream.Collectors.groupingBy(
				Transaction::getCategory,
				java.util.stream.Collectors.summingDouble(transaction -> Math.abs(transaction.getAmount()))
			));
	}

	public Transaction save(Transaction transaction) {
		return transactionRepository.save(transaction);
	}
}
