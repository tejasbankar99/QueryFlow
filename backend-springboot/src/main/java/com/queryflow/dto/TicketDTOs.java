package com.queryflow.dto;

import com.queryflow.entity.TicketCategory;
import com.queryflow.entity.TicketPriority;
import com.queryflow.entity.TicketStatus;
import jakarta.validation.constraints.NotBlank;

import java.time.LocalDateTime;
import java.util.List;

public class TicketDTOs {
    public record CreateTicketRequest(
            @NotBlank String title,
            @NotBlank String description,
            TicketCategory category,
            TicketPriority priority
    ) {}

    public record UpdateTicketRequest(
            TicketCategory category,
            TicketPriority priority,
            TicketStatus status,
            Long assignedAgentId
    ) {}

    public record AddCommentRequest(
            @NotBlank String content,
            boolean isInternal
    ) {}

    public record CommentResponse(
            Long id,
            Long authorId,
            String authorName,
            String authorRole,
            String content,
            boolean isInternal,
            LocalDateTime createdAt
    ) {}

    public record AttachmentResponse(
            Long id,
            String originalFilename,
            String contentType,
            long fileSize,
            String downloadUrl,
            LocalDateTime createdAt
    ) {}

    public record AiSuggestionResponse(
            Long id,
            TicketCategory suggestedCategory,
            TicketPriority suggestedPriority,
            String summary,
            String suggestedReply,
            double confidenceScore,
            String provider,
            boolean appliedByAgent,
            LocalDateTime createdAt
    ) {}

    public record TicketResponse(
            Long id,
            String ticketNumber,
            String title,
            String description,
            TicketCategory category,
            TicketPriority priority,
            TicketStatus status,
            Long customerId,
            String customerName,
            String customerEmail,
            Long assignedAgentId,
            String assignedAgentName,
            LocalDateTime slaDueAt,
            boolean slaBreached,
            LocalDateTime resolvedAt,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            List<CommentResponse> comments,
            List<AttachmentResponse> attachments,
            AiSuggestionResponse latestAiSuggestion
    ) {}
}
