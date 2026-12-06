package com.attijari.pfm_backend.service;

import com.attijari.pfm_backend.model.Objectif;
import com.attijari.pfm_backend.repository.ObjectifRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class ObjectifService {

    @Autowired
    private ObjectifRepository objectifRepository;

    public List<Objectif> getAllObjectifs() {
        return objectifRepository.findAll();
    }

    public Objectif saveObjectif(Objectif objectif) {
        return objectifRepository.save(objectif);
    }

    public Objectif updateMontant(Long id, Double montant) {
        Objectif obj = objectifRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Objectif non trouvé"));
        obj.setMontantActuel(obj.getMontantActuel() + montant);
        return objectifRepository.save(obj);
    }

    public void deleteObjectif(Long id) {
        objectifRepository.deleteById(id);
    }
}