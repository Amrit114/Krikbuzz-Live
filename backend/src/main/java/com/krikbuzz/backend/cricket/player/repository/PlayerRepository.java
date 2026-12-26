
package com.krikbuzz.backend.cricket.player.repository;

import com.krikbuzz.backend.cricket.player.entity.Player;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PlayerRepository extends JpaRepository<Player, Long> {

    List<Player> findAllByOrderByFullNameAsc();

    List<Player> findByTeam_IdOrderByFullNameAsc(Long teamId);
}
