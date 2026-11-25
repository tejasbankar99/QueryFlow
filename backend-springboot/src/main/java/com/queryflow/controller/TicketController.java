package com.queryflow.controller;

import com.queryflow.dto.AuthDTOs.UserSummary;
import com.queryflow.dto.TicketDTOs.*;
import com.queryflow.entity.Role;
import com.queryflow.entity.User;
import com.queryflow.service.AdminService;
import com.queryflow.service.AuthService;
import com.queryflow.service.TicketService;
import jakarta.validation.Valid;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {
    private final TicketService ticketService;
    private final AuthService authService;
    private final AdminService adminService;

    public TicketController(TicketService ticketService, AuthService authService, AdminService adminService) {
        this.ticketService = ticketService;
        this.authService = authService;
        this.adminService = adminService;
    }

    @GetMapping
    public List<TicketResponse> listTickets(Authentication auth) {
        User user = authService.getCurrentUser(auth.getName());
        return ticketService.listTickets(user);
    }

    @PostMapping
    public TicketResponse createTicket(@Valid @RequestBody CreateTicketRequest req, Authentication auth) {
        User user = authService.getCurrentUser(auth.getName());
        return ticketService.createTicket(req, user);
    }

    @GetMapping("/{id}")
    public TicketResponse getTicket(@PathVariable Long id, Authentication auth) {
        User user = authService.getCurrentUser(auth.getName());
        return ticketService.getTicket(id, user);
    }

    @PatchMapping("/{id}")
    public TicketResponse updateTicket(@PathVariable Long id, @RequestBody UpdateTicketRequest req, Authentication auth) {
        User user = authService.getCurrentUser(auth.getName());
        return ticketService.updateTicket(id, req, user);
    }

    @PostMapping("/{id}/comments")
    public CommentResponse addComment(@PathVariable Long id, @Valid @RequestBody AddCommentRequest req, Authentication auth) {
        User user = authService.getCurrentUser(auth.getName());
        return ticketService.addComment(id, req, user);
    }

    @PostMapping("/{id}/ai/analyze")
    public TicketResponse analyzeTicket(@PathVariable Long id, Authentication auth) {
        User user = authService.getCurrentUser(auth.getName());
        return ticketService.triggerAiAnalysis(id, user);
    }

    @PostMapping("/{id}/ai/apply")
    public TicketResponse applyAiSuggestion(@PathVariable Long id, Authentication auth) {
        User user = authService.getCurrentUser(auth.getName());
        return ticketService.applyAiSuggestion(id, user);
    }

    @GetMapping("/agents")
    public List<UserSummary> listAgents(Authentication auth) {
        User user = authService.getCurrentUser(auth.getName());
        if (user.getRole() == Role.CUSTOMER) {
            throw new AccessDeniedException("Customers cannot list support agents");
        }
        return adminService.listAgents();
    }
}
