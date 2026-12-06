package com.attijari.pfm_backend.controller;

import com.attijari.pfm_backend.service.InsightService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/insights")
public class InsightController {

    @Autowired
    private InsightService insightService;

    @GetMapping
    public List<Map<String, Object>> getInsights() {
        return insightService.generateInsights();
    }
}