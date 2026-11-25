package com.queryflow.service;

import com.queryflow.entity.Ticket;
import com.queryflow.repository.TicketRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class SlaMonitorService {
    private final TicketRepository ticketRepository;
    private final AiBridgeService aiBridgeService;

    public SlaMonitorService(TicketRepository ticketRepository, AiBridgeService aiBridgeService) {
        this.ticketRepository = ticketRepository;
        this.aiBridgeService = aiBridgeService;
    }

    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void checkSlaBreaches() {
        List<Ticket> breached = ticketRepository.findNewlyBreachedTickets(LocalDateTime.now());
        for (Ticket t : breached) {
            t.setSlaBreached(true);
            ticketRepository.save(t);
            aiBridgeService.emitRealtimeEvent("ticket:sla_breached", Map.of(
                    "ticketId", t.getId(),
                    "ticketNumber", t.getTicketNumber(),
                    "title", t.getTitle()
            ));
        }
    }
}
