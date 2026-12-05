package com.skyflow.server.support;

import com.skyflow.server.support.dto.TicketRequest;
import com.skyflow.server.support.dto.TicketResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/support")
public class SupportTicketController {

    private final SupportTicketService ticketService;

    public SupportTicketController(SupportTicketService ticketService) {
        this.ticketService = ticketService;
    }

    @PostMapping("/tickets")
    public ResponseEntity<TicketResponse> createTicket(
            @RequestBody TicketRequest req) {
        if (req.email() == null || req.email().isBlank() ||
            req.message() == null || req.message().isBlank()) {
            return ResponseEntity.badRequest().body(
                new TicketResponse(
                    false,
                    "Email and message are required.",
                    null
                )
            );
        }

        SupportTicket saved = ticketService.createTicket(req);

        return ResponseEntity.status(HttpStatus.CREATED).body(
            new TicketResponse(
                true,
                "Your support ticket has been registered successfully!",
                saved.getId(),
                saved.getStatus()
            )
        );
    }

    @GetMapping("/tickets")
    public ResponseEntity<Map<String, Object>> getAllTickets() {
        return ResponseEntity.ok(ticketService.getAllTicketsSummary());
    }

    @GetMapping("/tickets/user/{email}")
    public ResponseEntity<List<SupportTicket>> getTicketsByUser(
            @PathVariable String email) {
        return ResponseEntity.ok(
            ticketService.getTicketsByUser(email)
        );
    }
}
