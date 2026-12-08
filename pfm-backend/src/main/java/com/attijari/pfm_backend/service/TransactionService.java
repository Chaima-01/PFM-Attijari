package com.attijari.pfm_backend.service;

import com.attijari.pfm_backend.model.Transaction;
import com.attijari.pfm_backend.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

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

	/** Transactions d'un mois au format "YYYY-MM". */
	public List<Transaction> getTransactionsDuMois(String mois) {
		return transactionRepository.findByDateStartingWith(mois);
	}

	/**
	 * Mois de la transaction la plus récente ("YYYY-MM"),
	 * ou le mois courant s'il n'y a aucune transaction.
	 */
	public String getDernierMois() {
		return transactionRepository.findAll().stream()
			.map(Transaction::getDate)
			.filter(Objects::nonNull)
			.filter(d -> d.length() >= 7)
			.max(Comparator.naturalOrder())
			.map(d -> d.substring(0, 7))
			.orElse(YearMonth.now().toString());
	}

	// ── Totaux sur tout l'historique ──

	public Double getTotalDepenses() {
		return totalDepenses(getDepenses());
	}

	public Double getTotalRevenus() {
		return totalRevenus(getRevenus());
	}

	public Map<String, Double> getDepensesParCategorie() {
		return depensesParCategorie(getDepenses());
	}

	// ── Totaux pour un mois donné ──

	public Double getTotalDepenses(String mois) {
		return totalDepenses(getTransactionsDuMois(mois));
	}

	public Double getTotalRevenus(String mois) {
		return totalRevenus(getTransactionsDuMois(mois));
	}

	public Map<String, Double> getDepensesParCategorie(String mois) {
		return depensesParCategorie(getTransactionsDuMois(mois));
	}

	public Transaction save(Transaction transaction) {
		return transactionRepository.save(transaction);
	}

	// ── Calculs ──

	private static double totalDepenses(List<Transaction> transactions) {
		return transactions.stream()
			.map(Transaction::getAmount)
			.filter(a -> a != null && a < 0)
			.mapToDouble(Math::abs)
			.sum();
	}

	private static double totalRevenus(List<Transaction> transactions) {
		return transactions.stream()
			.map(Transaction::getAmount)
			.filter(a -> a != null && a > 0)
			.mapToDouble(Double::doubleValue)
			.sum();
	}

	private static Map<String, Double> depensesParCategorie(List<Transaction> transactions) {
		return transactions.stream()
			.filter(t -> t.getAmount() != null && t.getAmount() < 0 && t.getCategory() != null)
			.collect(Collectors.groupingBy(
				Transaction::getCategory,
				Collectors.summingDouble(t -> Math.abs(t.getAmount()))
			));
	}
}
