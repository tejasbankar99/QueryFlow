package com.queryflow.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "ai_suggestions")
public class AiSuggestion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ticket_id", nullable = false)
    private Ticket ticket;

    @Enumerated(EnumType.STRING)
    @Column(name = "suggested_category", nullable = false, length = 30)
    private TicketCategory suggestedCategory;

    @Enumerated(EnumType.STRING)
    @Column(name = "suggested_priority", nullable = false, length = 20)
    private TicketPriority suggestedPriority;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String summary;

    @Column(name = "suggested_reply", nullable = false, columnDefinition = "TEXT")
    private String suggestedReply;

    @Column(name = "confidence_score", nullable = false)
    private double confidenceScore = 0.85;

    @Column(nullable = false, length = 50)
    private String provider = "mock";

    @Column(name = "applied_by_agent", nullable = false)
    private boolean appliedByAgent = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Ticket getTicket() { return ticket; }
    public void setTicket(Ticket ticket) { this.ticket = ticket; }
    public TicketCategory getSuggestedCategory() { return suggestedCategory; }
    public void setSuggestedCategory(TicketCategory suggestedCategory) { this.suggestedCategory = suggestedCategory; }
    public TicketPriority getSuggestedPriority() { return suggestedPriority; }
    public void setSuggestedPriority(TicketPriority suggestedPriority) { this.suggestedPriority = suggestedPriority; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public String getSuggestedReply() { return suggestedReply; }
    public void setSuggestedReply(String suggestedReply) { this.suggestedReply = suggestedReply; }
    public double getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(double confidenceScore) { this.confidenceScore = confidenceScore; }
    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }
    public boolean isAppliedByAgent() { return appliedByAgent; }
    public void setAppliedByAgent(boolean appliedByAgent) { this.appliedByAgent = appliedByAgent; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
