package com.parking.common.pagination;

import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;

/** Parses optional page/size/sort query parameters with safe defaults and validation. */
public final class PageRequestParser {

    public static final int MAX_PAGE_SIZE = 200;

    private static final Set<String> ALLOWED_PROPERTIES = Set.of(
            "userId",
            "email",
            "fullName",
            "createdAt",
            "updatedAt",
            "vehicleId",
            "plateNumber",
            "lotId",
            "pricingRuleId",
            "sessionId",
            "entryTime",
            "status",
            "amount",
            "paymentId",
            "walletTransactionId",
            "ticketEventId");

    private PageRequestParser() {}

    public static Pageable parse(Integer page, Integer size, String sort, String defaultSort) {
        return parse(page, size, sort, defaultSort, Sort.Direction.ASC);
    }

    public static Pageable parse(
            Integer page, Integer size, String sort, String defaultSort, Sort.Direction defaultDirection) {
        int pageNumber = page == null ? 0 : page;
        int pageSize = size == null ? 50 : size;
        if (pageNumber < 0 || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
            throw invalid("Invalid pagination parameters", Map.of(
                    "page", "must be zero or greater",
                    "size", "must be between 1 and " + MAX_PAGE_SIZE));
        }

        String expression = sort == null || sort.isBlank() ? defaultSort : sort.trim();
        String[] parts = expression.split(",", -1);
        String property = parts[0].trim();
        if (!ALLOWED_PROPERTIES.contains(property)) {
            throw invalid("Invalid sort parameter", Map.of("sort", "unsupported sort property"));
        }
        Sort.Direction direction = defaultDirection;
        if (parts.length > 1 && !parts[1].isBlank()) {
            try {
                direction = Sort.Direction.fromString(parts[1].trim());
            } catch (IllegalArgumentException exception) {
                throw invalid("Invalid sort direction", Map.of("sort", "use asc or desc"));
            }
        }
        if (parts.length > 2) {
            throw invalid("Invalid sort parameter", Map.of("sort", "expected field[,asc|desc]"));
        }
        return PageRequest.of(pageNumber, pageSize, Sort.by(direction, property));
    }

    private static ApiException invalid(String message, Map<String, String> errors) {
        return new ApiException(
                HttpStatus.UNPROCESSABLE_ENTITY, ErrorCode.VALIDATION_FAILED.code(), message, errors);
    }
}
