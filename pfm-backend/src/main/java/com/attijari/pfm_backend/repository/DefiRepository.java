package com.attijari.pfm_backend.repository;

import com.attijari.pfm_backend.model.Defi;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DefiRepository extends JpaRepository<Defi, Long> {
    List<Defi> findByStatut(String statut);
    List<Defi> findByType(String type);
}