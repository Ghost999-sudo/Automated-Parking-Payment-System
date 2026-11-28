package com.parking.payment.mpesa;

import com.parking.common.exception.ApiException;
import com.parking.common.exception.ErrorCode;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Real Safaricom Daraja STK-push gateway. Credentials are supplied only through environment variables. */
@Component
@ConditionalOnProperty(name = "parking.mpesa.mode", havingValue = "real")
public class DarajaMpesaGateway implements MpesaGateway {

    private static final DateTimeFormatter DARAJA_TIME = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final String baseUrl;
    private final String consumerKey;
    private final String consumerSecret;
    private final String shortcode;
    private final String passkey;
    private final String callbackUrl;
    private final ZoneId displayTimeZone;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private volatile String cachedToken;
    private volatile Instant tokenExpiresAt = Instant.EPOCH;

    public DarajaMpesaGateway(
            @Value("${parking.mpesa.base-url}") String baseUrl,
            @Value("${parking.mpesa.consumer-key}") String consumerKey,
            @Value("${parking.mpesa.consumer-secret}") String consumerSecret,
            @Value("${parking.mpesa.shortcode}") String shortcode,
            @Value("${parking.mpesa.passkey}") String passkey,
            @Value("${parking.mpesa.callback-url}") String callbackUrl,
            @Qualifier("displayTimeZone") ZoneId displayTimeZone,
            ObjectMapper objectMapper) {
        this.baseUrl = stripTrailingSlash(baseUrl);
        this.consumerKey = consumerKey;
        this.consumerSecret = consumerSecret;
        this.shortcode = shortcode;
        this.passkey = passkey;
        this.callbackUrl = callbackUrl;
        this.displayTimeZone = displayTimeZone;
        this.objectMapper = objectMapper;
    }

    @Override
    public StkPushResult stkPush(
            String phoneNumber,
            BigDecimal amount,
            String accountReference,
            String description,
            String idempotencyKey) {
        String timestamp = LocalDateTime.now(displayTimeZone).format(DARAJA_TIME);
        String password = Base64.getEncoder().encodeToString(
                (shortcode + passkey + timestamp).getBytes(StandardCharsets.UTF_8));

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("BusinessShortCode", shortcode);
        body.put("Password", password);
        body.put("Timestamp", timestamp);
        body.put("TransactionType", "CustomerPayBillOnline");
        body.put("Amount", amount.toPlainString());
        body.put("PartyA", phoneNumber);
        body.put("PartyB", shortcode);
        body.put("PhoneNumber", phoneNumber);
        body.put("CallBackURL", callbackUrl);
        body.put("AccountReference", accountReference);
        body.put("TransactionDesc", description);

        JsonNode response = post("/mpesa/stkpush/v1/processrequest", body, accessToken());
        String resultCode = response.path("ResponseCode").asText();
        if (!"0".equals(resultCode)) {
            throw initiationFailed(response.path("ResponseDescription").asText("M-Pesa request rejected"));
        }
        return new StkPushResult(
                response.path("MerchantRequestID").asText(),
                response.path("CheckoutRequestID").asText(),
                resultCode,
                response.path("ResponseDescription").asText("Accepted"));
    }

    private synchronized String accessToken() {
        if (cachedToken != null && Instant.now().isBefore(tokenExpiresAt)) {
            return cachedToken;
        }
        String credentials = Base64.getEncoder().encodeToString(
                (consumerKey + ":" + consumerSecret).getBytes(StandardCharsets.UTF_8));
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(baseUrl + "/oauth/v1/generate?grant_type=client_credentials"))
                .header(HttpHeaders.AUTHORIZATION, "Basic " + credentials)
                .header(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                .GET()
                .timeout(Duration.ofSeconds(15))
                .build();
        JsonNode response = send(request);
        String token = response.path("access_token").asText();
        long expiresIn = response.path("expires_in").asLong(3599);
        if (token.isBlank()) {
            throw initiationFailed("Daraja did not return an access token");
        }
        cachedToken = token;
        tokenExpiresAt = Instant.now().plusSeconds(Math.max(60, expiresIn - 60));
        return token;
    }

    private JsonNode post(String path, Map<String, Object> body, String token) {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + path))
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .header(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .timeout(Duration.ofSeconds(20))
                    .build();
            return send(request);
        } catch (Exception exception) {
            throw initiationFailed("Unable to call the M-Pesa API");
        }
    }

    private JsonNode send(HttpRequest request) {
        try {
            HttpResponse<String> response =
                    httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw initiationFailed("M-Pesa API returned HTTP " + response.statusCode());
            }
            return objectMapper.readTree(response.body());
        } catch (java.io.IOException | InterruptedException exception) {
            if (exception instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            throw initiationFailed("Unable to reach the M-Pesa API");
        }
    }

    private static ApiException initiationFailed(String message) {
        return new ApiException(
                HttpStatus.BAD_GATEWAY, ErrorCode.PAYMENT_INITIATION_FAILED.code(), message);
    }

    private static String stripTrailingSlash(String value) {
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }
}
