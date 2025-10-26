package com.ott.web.service;

import com.ott.web.dto.OttDto.*;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class OttService {
  // 데모용 더미 데이터 (원하면 JPA Entity로 전환)
  public List<ContentDto> list() {
    return List.of(
      new ContentDto(1L, "보헤미안 랩소디", "음악", 2018, 4.7, null),
      new ContentDto(2L, "D.P.", "드라마", 2023, 4.5, null),
      new ContentDto(3L, "더 글로리", "복수", 2023, 4.6, null),
      new ContentDto(4L, "밀수", "범죄", 2023, 4.2, null)
    );
  }
}