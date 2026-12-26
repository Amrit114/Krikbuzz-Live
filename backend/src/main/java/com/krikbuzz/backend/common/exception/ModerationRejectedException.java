package com.krikbuzz.backend.common.exception;

public class ModerationRejectedException extends RuntimeException {
    private final String reason;

    public ModerationRejectedException(String message, String reason) {
        super(message);
        this.reason = reason;
    }

    public String getReason() {
        return reason;
    }
}
