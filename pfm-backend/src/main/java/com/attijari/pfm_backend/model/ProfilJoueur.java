package com.attijari.pfm_backend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Entity
@Table(name = "profil_joueur")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProfilJoueur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Integer pointsTotal;
    private String niveau;      // BRONZE, ARGENT, OR, PLATINE
    private Integer streak;     // jours consécutifs sans dépasser budget
    private Integer defisCompletes;
    private Integer badgesObtenus;
}