
package com.krikbuzz.backend.cricket.innings.repository;

import com.krikbuzz.backend.cricket.innings.entity.MatchInnings;

import org.springframework.data.jpa.repository.JpaRepository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;


import java.util.List;

public interface InningsRepository
        extends JpaRepository<MatchInnings, Long> {

    List<MatchInnings> findByMatch_IdOrderByInningsNumberAsc(
            Long matchId
    );

    Optional<MatchInnings> findByMatch_IdAndInningsNumber(
            Long matchId,
            Short inningsNumber
    );

    boolean existsByMatch_IdAndInningsNumber(
            Long matchId,
            Short inningsNumber
    );


    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM MatchInnings i WHERE i.id = :id")
    Optional<MatchInnings> findByIdForUpdate(@Param("id") Long id);

}
