package com.attijari.pfm_backend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Entity
@Table(name = "defis")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Defi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String titre;
    private String description;
    private String icone;
    private String type;        // BUDGET, EPARGNE, STREAK
    private Integer pointsRecompense;
    private String statut;      // EN_COURS, COMPLETE, ECHOUE
    private Double objectifValeur;
    private Double valeurActuelle;
    private String dateEcheance;
}