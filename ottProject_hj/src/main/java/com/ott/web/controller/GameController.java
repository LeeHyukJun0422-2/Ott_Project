package com.ott.web.controller;

import com.ott.web.dto.GameScoreDto.*;
import com.ott.web.service.GameScoreService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/game")
@RequiredArgsConstructor
public class GameController {
  private final GameScoreService gameScoreService;

  @PostMapping("/score")
  public ResponseEntity<MyBestResponse> submitScore(@AuthenticationPrincipal String username,
                                                    @RequestBody SubmitScoreRequest req) {
    return ResponseEntity.ok(gameScoreService.submit(username, req.gameCode(), req.score()));
  }

  @GetMapping("/score/me")
  public ResponseEntity<MyBestResponse> myBest(@AuthenticationPrincipal String username,
                                               @RequestParam String gameCode) {
    return ResponseEntity.ok(gameScoreService.myBest(username, gameCode));
  }

  @GetMapping("/leaderboard")
  public ResponseEntity<LeaderboardResponse> top(@RequestParam String gameCode,
                                                 @RequestParam(defaultValue = "10") int limit) {
    return ResponseEntity.ok(gameScoreService.top(gameCode, Math.max(1, Math.min(limit, 50))));
  }
}