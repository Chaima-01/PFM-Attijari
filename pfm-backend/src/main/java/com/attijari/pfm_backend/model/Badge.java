package com.attijari.pfm_backend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Entity
@Table(name = "badges")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Badge {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nom;
    private String description;
    private String icone;
    private String niveau;      // BRONZE, ARGENT, OR, PLATINE
    private Boolean obtenu;
    private String dateObtention;
    private Integer pointsRequis;
}