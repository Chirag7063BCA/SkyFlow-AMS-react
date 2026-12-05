package com.skyflow.server.support;

import com.skyflow.server.support.dto.TicketRequest;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class SupportTicketService {

    private final SupportTicketRepository ticketRepository;

    public SupportTicketService(SupportTicketRepository ticketRepository) {
        this.ticketRepository = ticketRepository;
    }

    public SupportTicket createTicket(TicketRequest req) {
        String email = req.email().trim().toLowerCase();
        String name = (req.fullName() != null && !req.fullName().isBlank())
                ? req.fullName().trim()
                : email.split("@")[0];
        String subject = (req.subject() != null && !req.subject().isBlank())
                ? req.subject().trim()
                : "General Inquiry";

        return ticketRepository.save(
            new SupportTicket(name, email, subject, req.message().trim())
        );
    }

    public Map<String, Object> getAllTicketsSummary() {
        var tickets = ticketRepository.findAllByOrderByCreatedAtDesc();
        return Map.of("totalTickets", tickets.size(), "tickets", tickets);
    }

    public List<SupportTicket> getTicketsByUser(String email) {
        return ticketRepository.findByEmailOrderByCreatedAtDesc(
            email.trim().toLowerCase()
        );
    }
}
