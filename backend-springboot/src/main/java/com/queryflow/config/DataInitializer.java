package com.queryflow.config;

import com.queryflow.entity.*;
import com.queryflow.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class DataInitializer implements CommandLineRunner {
    private final UserRepository userRepository;
    private final SlaPolicyRepository slaPolicyRepository;
    private final TicketRepository ticketRepository;
    private final TicketCommentRepository commentRepository;
    private final AiSuggestionRepository aiSuggestionRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserRepository userRepository,
            SlaPolicyRepository slaPolicyRepository,
            TicketRepository ticketRepository,
            TicketCommentRepository commentRepository,
            AiSuggestionRepository aiSuggestionRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.slaPolicyRepository = slaPolicyRepository;
        this.ticketRepository = ticketRepository;
        this.commentRepository = commentRepository;
        this.aiSuggestionRepository = aiSuggestionRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedSlaPolicies();
        User admin = ensureUser("Alex Rivera", "admin@queryflow.io", Role.ADMIN, "Operations");
        User agent1 = ensureUser("Maya Lin", "agent1@queryflow.io", Role.AGENT, "Technical Support");
        User agent2 = ensureUser("Liam Patel", "agent2@queryflow.io", Role.AGENT, "Billing & Accounts");
        User customer = ensureUser("Jordan Taylor", "customer@queryflow.io", Role.CUSTOMER, null);

        if (ticketRepository.count() == 0) {
            Ticket t1 = new Ticket();
            t1.setTicketNumber("QF-1001");
            t1.setTitle("Double charge on monthly Pro subscription invoice");
            t1.setDescription("I was charged twice ($49.00 x 2) on my Visa card for this month's Pro plan renewal. Please refund the duplicate transaction.");
            t1.setCategory(TicketCategory.BILLING);
            t1.setPriority(TicketPriority.HIGH);
            t1.setStatus(TicketStatus.IN_PROGRESS);
            t1.setCustomer(customer);
            t1.setAssignedAgent(agent2);
            t1.setSlaDueAt(LocalDateTime.now().plusHours(6));
            ticketRepository.save(t1);

            TicketComment c1 = new TicketComment();
            c1.setTicket(t1);
            c1.setAuthor(agent2);
            c1.setContent("Hi Jordan, I can see the duplicate authorization on our billing gateway. I have initiated the refund for the second charge.");
            c1.setInternal(false);
            commentRepository.save(c1);

            AiSuggestion ai1 = new AiSuggestion();
            ai1.setTicket(t1);
            ai1.setSuggestedCategory(TicketCategory.BILLING);
            ai1.setSuggestedPriority(TicketPriority.HIGH);
            ai1.setSummary("Customer reports a duplicate $49.00 Pro plan charge and requests a refund.");
            ai1.setSuggestedReply("Hello Jordan, thank you for reaching out. We apologize for the duplicate charge on your Pro subscription. I have verified the transaction and initiated a full refund for the extra charge, which should reflect within 3-5 business days.");
            ai1.setConfidenceScore(0.94);
            ai1.setProvider("mock");
            ai1.setAppliedByAgent(true);
            aiSuggestionRepository.save(ai1);

            Ticket t2 = new Ticket();
            t2.setTicketNumber("QF-1002");
            t2.setTitle("API webhook returning 502 Bad Gateway intermittently");
            t2.setDescription("Since yesterday's release, our production webhook endpoint receives 502 errors roughly 20% of the time during peak traffic.");
            t2.setCategory(TicketCategory.TECHNICAL);
            t2.setPriority(TicketPriority.URGENT);
            t2.setStatus(TicketStatus.OPEN);
            t2.setCustomer(customer);
            t2.setAssignedAgent(agent1);
            t2.setSlaDueAt(LocalDateTime.now().plusHours(2));
            ticketRepository.save(t2);

            AiSuggestion ai2 = new AiSuggestion();
            ai2.setTicket(t2);
            ai2.setSuggestedCategory(TicketCategory.TECHNICAL);
            ai2.setSuggestedPriority(TicketPriority.URGENT);
            ai2.setSummary("Production webhook experiencing intermittent 502 Bad Gateway errors (~20% failure rate) post-release.");
            ai2.setSuggestedReply("Hi Jordan, I'm sorry to hear about the intermittent 502 errors on your webhook. I've flagged this as Urgent for our engineering team and am checking the gateway logs now. Could you share a sample request ID or timestamp?");
            ai2.setConfidenceScore(0.91);
            ai2.setProvider("mock");
            ai2.setAppliedByAgent(false);
            aiSuggestionRepository.save(ai2);

            Ticket t3 = new Ticket();
            t3.setTicketNumber("QF-1003");
            t3.setTitle("Add dark mode export for PDF analytics reports");
            t3.setDescription("It would be great if exported monthly analytics PDFs could optionally use our team's dark theme.");
            t3.setCategory(TicketCategory.FEATURE_REQUEST);
            t3.setPriority(TicketPriority.LOW);
            t3.setStatus(TicketStatus.RESOLVED);
            t3.setCustomer(customer);
            t3.setAssignedAgent(agent1);
            t3.setSlaDueAt(LocalDateTime.now().plusDays(1));
            t3.setResolvedAt(LocalDateTime.now().minusHours(4));
            ticketRepository.save(t3);
        }
    }

    private void seedSlaPolicies() {
        createSlaIfMissing(TicketPriority.LOW, 240, 2880);
        createSlaIfMissing(TicketPriority.MEDIUM, 120, 1440);
        createSlaIfMissing(TicketPriority.HIGH, 30, 480);
        createSlaIfMissing(TicketPriority.URGENT, 15, 120);
    }

    private void createSlaIfMissing(TicketPriority priority, int responseMin, int resolutionMin) {
        if (slaPolicyRepository.findByPriority(priority).isEmpty()) {
            SlaPolicy policy = new SlaPolicy();
            policy.setPriority(priority);
            policy.setResponseTimeMinutes(responseMin);
            policy.setResolutionTimeMinutes(resolutionMin);
            slaPolicyRepository.save(policy);
        }
    }

    private User ensureUser(String name, String email, Role role, String department) {
        return userRepository.findByEmail(email).orElseGet(() -> {
            User u = new User();
            u.setName(name);
            u.setEmail(email);
            u.setPasswordHash(passwordEncoder.encode("password123"));
            u.setRole(role);
            u.setDepartment(department);
            u.setActive(true);
            return userRepository.save(u);
        });
    }
}
