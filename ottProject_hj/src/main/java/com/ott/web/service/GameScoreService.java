package com.ott.web.service;

import com.ott.web.dto.GameScore;
import com.ott.web.dto.User;
import com.ott.web.dto.GameScoreDto.*;
import com.ott.web.repository.GameScoreRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class GameScoreService {
  private final GameScoreRepository repo;
  private final UserService userService; // username→User 로드

  @Transactional
  public MyBestResponse submit(String username, String gameCode, Integer score) {
    User user = userService.load(username);
    var gsOpt = repo.findByUserAndGameCode(user, gameCode);

    boolean updated = false;
    int best;
    if (gsOpt.isEmpty()) {
      best = score;
      repo.save(GameScore.builder()
          .user(user).gameCode(gameCode).bestScore(score).build());
      updated = true;
    } else {
      var gs = gsOpt.get();
      if (score != null && score > gs.getBestScore()) {
        gs.setBestScore(score);
        // JPA dirty checking으로 업데이트
        updated = true;
      }
      best = gs.getBestScore();
    }

    // 내 랭크: 나보다 점수 큰 사람 수 + 1
    int rank = (int) repo.countByGameCodeAndBestScoreGreaterThan(gameCode, best) + 1;
    return new MyBestResponse(gameCode, best, updated, rank);
  }

  @Transactional(readOnly = true)
  public MyBestResponse myBest(String username, String gameCode) {
    User user = userService.load(username);
    var gs = repo.findByUserAndGameCode(user, gameCode).orElse(null);
    if (gs == null) return new MyBestResponse(gameCode, null, false, null);

    int rank = (int) repo.countByGameCodeAndBestScoreGreaterThan(gameCode, gs.getBestScore()) + 1;
    return new MyBestResponse(gameCode, gs.getBestScore(), false, rank);
  }

  @Transactional(readOnly = true)
  public LeaderboardResponse top(String gameCode, int limit) {
    var list = repo.findTop10ByGameCodeOrderByBestScoreDescUpdatedAtAsc(gameCode)
        .stream().limit(limit)
        .map(gs -> new LeaderEntry(gs.getUser().getUsername(), gs.getBestScore()))
        .collect(Collectors.toList());
    return new LeaderboardResponse(gameCode, list);
  }
}