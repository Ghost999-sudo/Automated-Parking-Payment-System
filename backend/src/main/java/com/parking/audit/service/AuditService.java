package com.parking.audit.service;

import com.parking.audit.entity.AuditLog;
import com.parking.audit.repository.AuditLogRepository;
import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Service
@Transactional
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    public AuditService(AuditLogRepository auditLogRepository, ObjectMapper objectMapper) {
        this.auditLogRepository = auditLogRepository;
        this.objectMapper = objectMapper;
    }

    public void record(Long userId, String action, String entityType, Long entityId,
            Map<String, Object> details, String ipAddress) {
        String json;
        try {
            json = objectMapper.writeValueAsString(details == null ? Map.of() : details);
        } catch (Exception exception) {
            throw new ApiException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    ErrorCode.INTERNAL_ERROR.code(),
                    "Unable to record audit details",
                    Map.of());
        }

        auditLogRepository.save(new AuditLog(
                userId, action, entityType, entityId, json, truncate(ipAddress, 45)));
    }

    /** System-originated events have no user actor; the detail map records the SYSTEM actor type. */
    public void recordSystem(String action, String entityType, Long entityId,
            Map<String, Object> details, String source) {
        Map<String, Object> enriched = new java.util.LinkedHashMap<>();
        enriched.put("actorType", "SYSTEM");
        if (details != null) {
            enriched.putAll(details);
        }
        record(null, action, entityType, entityId, enriched, source);
    }

    private static String truncate(String value, int maxLength) {
        if (value == null || value.length() <= maxLength) {
            return value;
        }
        return value.substring(0, maxLength);
    }
}
