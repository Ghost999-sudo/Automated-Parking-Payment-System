package com.parking.ticket.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "ticket_events")
public class TicketEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ticket_event_id")
    private Long ticketEventId;

    @Column(name = "session_id", nullable = false)
    private Long sessionId;

    @Column(name = "performed_by", nullable = false)
    private Long performedBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, length = 20)
    private TicketEventType eventType;

    @Column(name = "token_hash", nullable = false, length = 64)
    private String tokenHash;

    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    protected TicketEvent() {
    }

    public TicketEvent(Long sessionId, Long performedBy, TicketEventType eventType, String tokenHash) {
        this.sessionId = sessionId;
        this.performedBy = performedBy;
        this.eventType = eventType;
        this.tokenHash = tokenHash;
    }

    public Long getTicketEventId() {
        return ticketEventId;
    }

    public Long getSessionId() {
        return sessionId;
    }

    public Long getPerformedBy() {
        return performedBy;
    }

    public TicketEventType getEventType() {
        return eventType;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
