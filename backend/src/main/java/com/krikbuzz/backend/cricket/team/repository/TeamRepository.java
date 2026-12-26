
package com.krikbuzz.backend.cricket.team.repository;

import com.krikbuzz.backend.cricket.team.entity.Team;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TeamRepository extends JpaRepository<Team, Long> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsByShortNameIgnoreCase(String shortName);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    boolean existsByShortNameIgnoreCaseAndIdNot(
            String shortName, Long id);

    List<Team> findAllByOrderByNameAsc();
}
