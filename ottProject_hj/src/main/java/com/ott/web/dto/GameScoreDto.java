package com.ott.web.dto;

import java.util.List;

public class GameScoreDto {
  public record SubmitScoreRequest(String gameCode, Integer score) {}
  public record MyBestResponse(String gameCode, Integer best, boolean updated, Integer rank) {}
  public record LeaderEntry(String username, Integer best) {}
  public record LeaderboardResponse(String gameCode, List<LeaderEntry> top) {}
}
