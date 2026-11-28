package com.parking.ticket.repository;

import com.parking.ticket.entity.TicketEvent;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketEventRepository extends JpaRepository<TicketEvent, Long> {

    List<TicketEvent> findBySessionIdOrderByTicketEventId(Long sessionId);
}
