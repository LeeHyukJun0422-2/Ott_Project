package com.ott.web.dto;

import java.util.List;

public class OttDto {

  public record ContentDto(Long id, String title, String genre, Integer year, Double rating, String imgUrl) {}

  public record SelectRequest(Long id) {}

  public record SelectionResult(String username, Long contentId) {}

  public record ContentList(List<ContentDto> items) {}
}