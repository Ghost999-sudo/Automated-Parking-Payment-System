package com.parking.report.dto;

import java.math.BigDecimal;

public record RevenueBucket(String period, BigDecimal amount, long paymentCount) {
}
