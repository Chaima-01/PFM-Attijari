package com.attijari.pfm_backend.controller;

import com.attijari.pfm_backend.model.Objectif;
import com.attijari.pfm_backend.service.ObjectifService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/objectifs")
public class ObjectifController {

    @Autowired
    private ObjectifService objectifService;

    @GetMapping
    public List<Objectif> getAll() {
        return objectifService.getAllObjectifs();
    }

    @PostMapping
    public Objectif create(@RequestBody Objectif objectif) {
        return objectifService.saveObjectif(objectif);
    }

    @PutMapping("/{id}/versement")
    public Objectif versement(@PathVariable Long id, @RequestBody Map<String, Double> body) {
        return objectifService.updateMontant(id, body.get("montant"));
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        objectifService.deleteObjectif(id);
    }
}