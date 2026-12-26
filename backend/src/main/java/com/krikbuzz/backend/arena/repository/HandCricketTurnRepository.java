package com.krikbuzz.backend.arena.repository;

import com.krikbuzz.backend.arena.entity.HandCricketTurn;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HandCricketTurnRepository extends JpaRepository<HandCricketTurn, Long> {
    List<HandCricketTurn> findByRoomIdOrderByInningsNumberAscTurnNumberAsc(Long roomId);
    long countByRoomIdAndInningsNumber(Long roomId, Short inningsNumber);
}
