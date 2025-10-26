package com.ott.web.repository;

import com.ott.web.dto.GameScore;
import com.ott.web.dto.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GameScoreRepository extends JpaRepository<GameScore, Long> {
  Optional<GameScore> findByUserAndGameCode(User user, String gameCode);
  List<GameScore> findTop10ByGameCodeOrderByBestScoreDescUpdatedAtAsc(String gameCode);

  long countByGameCodeAndBestScoreGreaterThan(String gameCode, Integer score); // 내 랭크 계산용
}