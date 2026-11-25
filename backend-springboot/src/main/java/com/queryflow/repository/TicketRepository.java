package com.queryflow.repository;

import com.queryflow.entity.Ticket;
import com.queryflow.entity.TicketPriority;
import com.queryflow.entity.TicketStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.List;

public interface TicketRepository extends JpaRepository<Ticket, Long> {
    List<Ticket> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<Ticket> findByAssignedAgentIdOrderByCreatedAtDesc(Long agentId);
    List<Ticket> findAllByOrderByCreatedAtDesc();
    List<Ticket> findByStatusOrderByCreatedAtDesc(TicketStatus status);
    long countByStatus(TicketStatus status);
    long countByPriority(TicketPriority priority);
    long countBySlaBreachedTrue();

    @Query("SELECT t FROM Ticket t WHERE t.slaBreached = false AND t.status NOT IN ('RESOLVED', 'CLOSED') AND t.slaDueAt IS NOT NULL AND t.slaDueAt < :now")
    List<Ticket> findNewlyBreachedTickets(LocalDateTime now);
}
