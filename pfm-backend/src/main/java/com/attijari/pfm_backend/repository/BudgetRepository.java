package com.attijari.pfm_backend.repository;

import com.attijari.pfm_backend.model.Budget;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface BudgetRepository extends JpaRepository<Budget, Long> {
    List<Budget> findByMois(String mois);
    Optional<Budget> findByCategoryAndMois(String category, String mois);
}