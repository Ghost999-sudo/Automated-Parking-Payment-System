ALTER TABLE payments
    ADD COLUMN provider_receipt VARCHAR(100) DEFAULT NULL AFTER provider_reference;
