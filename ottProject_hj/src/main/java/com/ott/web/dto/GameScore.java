package com.ott.web.dto;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.Instant;

@Entity
@Table(
  name = "game_score",
  uniqueConstraints = @UniqueConstraint(name="ux_score_user_game", columnNames = {"user_id","game_code"}),
  indexes = {
    @Index(name="ix_score_game", columnList = "game_code"),
    @Index(name="ix_score_game_best", columnList = "game_code,best_score") // MySQL은 DESC 인덱스 생략해도 OK
  }
)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class GameScore {

  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  @JoinColumn(name = "user_id")
  private User user;

  @Column(name = "game_code", nullable = false, length = 50)
  private String gameCode; // 예: "colortiles", "apple"

  @Column(name = "best_score", nullable = false)
  private Integer bestScore;

  @CreationTimestamp
  @Column(name = "created_at", updatable = false)
  private Instant createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at")
  private Instant updatedAt;
}