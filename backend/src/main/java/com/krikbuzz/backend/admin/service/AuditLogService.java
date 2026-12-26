package com.krikbuzz.backend.admin.service;

import com.krikbuzz.backend.admin.entity.AuditLog;
import com.krikbuzz.backend.admin.repository.AuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void record(Long actorUserId, String actorEmail, String action, String targetType, String targetId, String details) {
        AuditLog log = new AuditLog();
        log.setActorUserId(actorUserId);
        log.setActorEmail(actorEmail == null ? "system" : actorEmail);
        log.setAction(action);
        log.setTargetType(targetType);
        log.setTargetId(targetId);
        log.setDetails(details);
        auditLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public List<AuditLog> recentLogs() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc();
    }
}
