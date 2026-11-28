CREATE TABLE wallet_deposit_requests (
    deposit_request_id BIGINT(20) NOT NULL AUTO_INCREMENT,
    owner_id BIGINT(20) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    account_reference VARCHAR(100) NOT NULL,
    idempotency_key VARCHAR(100) NOT NULL,
    checkout_request_id VARCHAR(150) DEFAULT NULL,
    merchant_request_id VARCHAR(150) DEFAULT NULL,
    status ENUM('PENDING', 'SUCCESS', 'FAILED') NOT NULL DEFAULT 'PENDING',
    processed_at DATETIME DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP(),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP() ON UPDATE CURRENT_TIMESTAMP(),
    PRIMARY KEY (deposit_request_id),
    UNIQUE KEY uq_wallet_deposit_idempotency (idempotency_key),
    UNIQUE KEY uq_wallet_deposit_checkout (checkout_request_id),
    CONSTRAINT fk_wallet_deposit_owner FOREIGN KEY (owner_id) REFERENCES users (user_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_wallet_deposit_amount CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
