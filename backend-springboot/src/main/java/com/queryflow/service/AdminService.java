package com.queryflow.service;

import com.queryflow.dto.AuthDTOs.UserSummary;
import com.queryflow.entity.Role;
import com.queryflow.entity.SlaPolicy;
import com.queryflow.entity.User;
import com.queryflow.repository.SlaPolicyRepository;
import com.queryflow.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AdminService {
    private final UserRepository userRepository;
    private final SlaPolicyRepository slaPolicyRepository;

    public AdminService(UserRepository userRepository, SlaPolicyRepository slaPolicyRepository) {
        this.userRepository = userRepository;
        this.slaPolicyRepository = slaPolicyRepository;
    }

    public List<UserSummary> listAllUsers() {
        return userRepository.findAll().stream().map(AuthService::toSummary).toList();
    }

    public List<UserSummary> listAgents() {
        return userRepository.findByRoleAndActiveTrue(Role.AGENT).stream().map(AuthService::toSummary).toList();
    }

    @Transactional
    public UserSummary updateUserRoleOrStatus(Long userId, Role role, Boolean active, String department) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));
        if (role != null) user.setRole(role);
        if (active != null) user.setActive(active);
        if (department != null) user.setDepartment(department);
        return AuthService.toSummary(userRepository.save(user));
    }

    public List<SlaPolicy> listSlaPolicies() {
        return slaPolicyRepository.findAll();
    }

    @Transactional
    public SlaPolicy updateSlaPolicy(Long id, int responseTimeMinutes, int resolutionTimeMinutes) {
        SlaPolicy policy = slaPolicyRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("SLA Policy not found: " + id));
        policy.setResponseTimeMinutes(responseTimeMinutes);
        policy.setResolutionTimeMinutes(resolutionTimeMinutes);
        return slaPolicyRepository.save(policy);
    }
}
