package com.krikbuzz.backend.arena.repository;

import com.krikbuzz.backend.arena.entity.HandCricketRoom;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface HandCricketRoomRepository extends JpaRepository<HandCricketRoom, Long> {
    Optional<HandCricketRoom> findByRoomCode(String roomCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM HandCricketRoom r WHERE r.roomCode = :code")
    Optional<HandCricketRoom> findByRoomCodeForUpdate(@Param("code") String code);

    List<HandCricketRoom> findTop20ByIsPrivateFalseAndStatusOrderByCreatedAtDesc(String status);
    List<HandCricketRoom> findByStatus(String status);
    List<HandCricketRoom> findTop20ByHostUserIdOrGuestUserIdOrderByUpdatedAtDesc(Long hostId, Long guestId);
}
