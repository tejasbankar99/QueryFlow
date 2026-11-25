package com.queryflow.controller;

import com.queryflow.dto.AuthDTOs.UserSummary;
import com.queryflow.entity.Role;
import com.queryflow.entity.SlaPolicy;
import com.queryflow.service.AdminService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/users")
    public List<UserSummary> listUsers() {
        return adminService.listAllUsers();
    }

    @GetMapping("/agents")
    public List<UserSummary> listAgents() {
        return adminService.listAgents();
    }

    @PatchMapping("/users/{id}")
    public UserSummary updateUser(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Role role = body.get("role") != null ? Role.valueOf(body.get("role").toString()) : null;
        Boolean active = body.get("active") != null ? Boolean.valueOf(body.get("active").toString()) : null;
        String department = body.get("department") != null ? body.get("department").toString() : null;
        return adminService.updateUserRoleOrStatus(id, role, active, department);
    }

    @GetMapping("/sla-policies")
    public List<SlaPolicy> listSlaPolicies() {
        return adminService.listSlaPolicies();
    }

    @PutMapping("/sla-policies/{id}")
    public SlaPolicy updateSlaPolicy(@PathVariable Long id, @RequestBody Map<String, Integer> body) {
        int responseMin = body.getOrDefault("responseTimeMinutes", 60);
        int resolutionMin = body.getOrDefault("resolutionTimeMinutes", 480);
        return adminService.updateSlaPolicy(id, responseMin, resolutionMin);
    }
}
