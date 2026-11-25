package com.queryflow.service;

import com.queryflow.dto.TicketDTOs.*;
import com.queryflow.entity.*;
import com.queryflow.repository.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class TicketService {
    private final TicketRepository ticketRepository;
    private final TicketCommentRepository commentRepository;
    private final AttachmentRepository attachmentRepository;
    private final AiSuggestionRepository aiSuggestionRepository;
    private final SlaPolicyRepository slaPolicyRepository;
    private final UserRepository userRepository;
    private final AiBridgeService aiBridgeService;

    public TicketService(
            TicketRepository ticketRepository,
            TicketCommentRepository commentRepository,
            AttachmentRepository attachmentRepository,
            AiSuggestionRepository aiSuggestionRepository,
            SlaPolicyRepository slaPolicyRepository,
            UserRepository userRepository,
            AiBridgeService aiBridgeService
    ) {
        this.ticketRepository = ticketRepository;
        this.commentRepository = commentRepository;
        this.attachmentRepository = attachmentRepository;
        this.aiSuggestionRepository = aiSuggestionRepository;
        this.slaPolicyRepository = slaPolicyRepository;
        this.userRepository = userRepository;
        this.aiBridgeService = aiBridgeService;
    }

    @Transactional
    public TicketResponse createTicket(CreateTicketRequest req, User customer) {
        Ticket ticket = new Ticket();
        long nextNum = 1001 + ticketRepository.count();
        ticket.setTicketNumber("QF-" + nextNum);
        ticket.setTitle(req.title());
        ticket.setDescription(req.description());
        ticket.setCategory(req.category() != null ? req.category() : TicketCategory.GENERAL);
        ticket.setPriority(req.priority() != null ? req.priority() : TicketPriority.MEDIUM);
        ticket.setStatus(TicketStatus.OPEN);
        ticket.setCustomer(customer);
        ticket.setSlaDueAt(calculateSlaDue(ticket.getPriority()));

        Ticket saved = ticketRepository.save(ticket);
        aiBridgeService.analyzeTicket(saved);
        aiBridgeService.emitRealtimeEvent("ticket:created", Map.of(
                "ticketId", saved.getId(),
                "ticketNumber", saved.getTicketNumber(),
                "title", saved.getTitle(),
                "priority", saved.getPriority().name()
        ));
        return toResponse(saved, customer.getRole());
    }

    @Transactional(readOnly = true)
    public List<TicketResponse> listTickets(User user) {
        List<Ticket> tickets = switch (user.getRole()) {
            case CUSTOMER -> ticketRepository.findByCustomerIdOrderByCreatedAtDesc(user.getId());
            case AGENT, ADMIN -> ticketRepository.findAllByOrderByCreatedAtDesc();
        };
        return tickets.stream().map(t -> toResponse(t, user.getRole())).toList();
    }

    @Transactional(readOnly = true)
    public TicketResponse getTicket(Long id, User user) {
        Ticket ticket = findTicketOrThrow(id);
        enforceReadAccess(ticket, user);
        return toResponse(ticket, user.getRole());
    }

    @Transactional
    public TicketResponse updateTicket(Long id, UpdateTicketRequest req, User actor) {
        Ticket ticket = findTicketOrThrow(id);
        if (actor.getRole() == Role.CUSTOMER) {
            throw new AccessDeniedException("Customers cannot modify ticket workflow fields");
        }
        if (req.category() != null) ticket.setCategory(req.category());
        if (req.priority() != null && req.priority() != ticket.getPriority()) {
            ticket.setPriority(req.priority());
            ticket.setSlaDueAt(calculateSlaDue(req.priority()));
        }
        if (req.status() != null) {
            ticket.setStatus(req.status());
            if (req.status() == TicketStatus.RESOLVED || req.status() == TicketStatus.CLOSED) {
                if (ticket.getResolvedAt() == null) ticket.setResolvedAt(LocalDateTime.now());
            } else {
                ticket.setResolvedAt(null);
            }
        }
        if (req.assignedAgentId() != null) {
            User agent = userRepository.findById(req.assignedAgentId())
                    .orElseThrow(() -> new IllegalArgumentException("Agent not found"));
            ticket.setAssignedAgent(agent);
        }

        Ticket saved = ticketRepository.save(ticket);
        aiBridgeService.emitRealtimeEvent("ticket:updated", Map.of(
                "ticketId", saved.getId(),
                "ticketNumber", saved.getTicketNumber(),
                "status", saved.getStatus().name(),
                "priority", saved.getPriority().name()
        ));
        return toResponse(saved, actor.getRole());
    }

    @Transactional
    public CommentResponse addComment(Long ticketId, AddCommentRequest req, User author) {
        Ticket ticket = findTicketOrThrow(ticketId);
        enforceReadAccess(ticket, author);
        boolean isInternal = req.isInternal() && author.getRole() != Role.CUSTOMER;

        TicketComment comment = new TicketComment();
        comment.setTicket(ticket);
        comment.setAuthor(author);
        comment.setContent(req.content());
        comment.setInternal(isInternal);
        TicketComment saved = commentRepository.save(comment);

        aiBridgeService.emitRealtimeEvent("ticket:commented", Map.of(
                "ticketId", ticket.getId(),
                "ticketNumber", ticket.getTicketNumber(),
                "authorName", author.getName(),
                "isInternal", isInternal
        ));
        return toCommentResponse(saved);
    }

    @Transactional
    public TicketResponse triggerAiAnalysis(Long ticketId, User actor) {
        if (actor.getRole() == Role.CUSTOMER) {
            throw new AccessDeniedException("Only agents or admins can trigger AI analysis");
        }
        Ticket ticket = findTicketOrThrow(ticketId);
        aiBridgeService.analyzeTicket(ticket);
        return toResponse(ticket, actor.getRole());
    }

    @Transactional
    public TicketResponse applyAiSuggestion(Long ticketId, User actor) {
        if (actor.getRole() == Role.CUSTOMER) {
            throw new AccessDeniedException("Only agents or admins can apply AI suggestions");
        }
        Ticket ticket = findTicketOrThrow(ticketId);
        AiSuggestion suggestion = aiSuggestionRepository.findTopByTicketIdOrderByCreatedAtDesc(ticketId)
                .orElseThrow(() -> new IllegalArgumentException("No AI suggestion available for this ticket"));

        ticket.setCategory(suggestion.getSuggestedCategory());
        ticket.setPriority(suggestion.getSuggestedPriority());
        ticket.setSlaDueAt(calculateSlaDue(suggestion.getSuggestedPriority()));
        suggestion.setAppliedByAgent(true);

        aiSuggestionRepository.save(suggestion);
        Ticket saved = ticketRepository.save(ticket);
        aiBridgeService.emitRealtimeEvent("ticket:updated", Map.of(
                "ticketId", saved.getId(),
                "ticketNumber", saved.getTicketNumber(),
                "status", saved.getStatus().name()
        ));
        return toResponse(saved, actor.getRole());
    }

    public Ticket findTicketOrThrow(Long id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Ticket not found: " + id));
    }

    public void enforceReadAccess(Ticket ticket, User user) {
        if (user.getRole() == Role.CUSTOMER && !ticket.getCustomer().getId().equals(user.getId())) {
            throw new AccessDeniedException("You do not have access to this ticket");
        }
    }

    private LocalDateTime calculateSlaDue(TicketPriority priority) {
        int minutes = slaPolicyRepository.findByPriority(priority)
                .map(SlaPolicy::getResolutionTimeMinutes)
                .orElse(1440);
        return LocalDateTime.now().plusMinutes(minutes);
    }

    private TicketResponse toResponse(Ticket t, Role viewerRole) {
        List<TicketComment> comments = viewerRole == Role.CUSTOMER
                ? commentRepository.findByTicketIdAndInternalFalseOrderByCreatedAtAsc(t.getId())
                : commentRepository.findByTicketIdOrderByCreatedAtAsc(t.getId());

        List<Attachment> attachments = attachmentRepository.findByTicketIdOrderByCreatedAtDesc(t.getId());
        AiSuggestion ai = viewerRole == Role.CUSTOMER
                ? null
                : aiSuggestionRepository.findTopByTicketIdOrderByCreatedAtDesc(t.getId()).orElse(null);

        return new TicketResponse(
                t.getId(),
                t.getTicketNumber(),
                t.getTitle(),
                t.getDescription(),
                t.getCategory(),
                t.getPriority(),
                t.getStatus(),
                t.getCustomer().getId(),
                t.getCustomer().getName(),
                t.getCustomer().getEmail(),
                t.getAssignedAgent() != null ? t.getAssignedAgent().getId() : null,
                t.getAssignedAgent() != null ? t.getAssignedAgent().getName() : null,
                t.getSlaDueAt(),
                t.isSlaBreached(),
                t.getResolvedAt(),
                t.getCreatedAt(),
                t.getUpdatedAt(),
                comments.stream().map(this::toCommentResponse).toList(),
                attachments.stream().map(a -> new AttachmentResponse(
                        a.getId(),
                        a.getOriginalFilename(),
                        a.getContentType(),
                        a.getFileSize(),
                        "/api/attachments/download/" + a.getStoredFilename(),
                        a.getCreatedAt()
                )).toList(),
                ai != null ? new AiSuggestionResponse(
                        ai.getId(),
                        ai.getSuggestedCategory(),
                        ai.getSuggestedPriority(),
                        ai.getSummary(),
                        ai.getSuggestedReply(),
                        ai.getConfidenceScore(),
                        ai.getProvider(),
                        ai.isAppliedByAgent(),
                        ai.getCreatedAt()
                ) : null
        );
    }

    private CommentResponse toCommentResponse(TicketComment c) {
        return new CommentResponse(
                c.getId(),
                c.getAuthor().getId(),
                c.getAuthor().getName(),
                c.getAuthor().getRole().name(),
                c.getContent(),
                c.isInternal(),
                c.getCreatedAt()
        );
    }
}
