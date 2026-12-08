package com.attijari.pfm_backend.repository;

import com.attijari.pfm_backend.model.Objectif;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ObjectifRepository extends JpaRepository<Objectif, Long> {}