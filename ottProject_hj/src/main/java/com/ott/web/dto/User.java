package com.ott.web.dto;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "users", indexes = @Index(name="ux_users_username", columnList = "username", unique = true))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User {

  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable=false, length=50, unique=true)
  private String username;

  // 기본 네이밍 전략(스네이크)로 컬럼명이 password_hash
  @Column(nullable=false, name = "password_hash")
  private String passwordHash;

  @Column(nullable=false, length=20)
  private String role; // "USER"
}