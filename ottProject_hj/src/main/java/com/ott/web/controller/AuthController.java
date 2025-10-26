package com.ott.web.controller;

import com.ott.web.dto.AuthDto.*;
import com.ott.web.service.UserService;
import com.ott.web.config.JwtUtil;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
  private final UserService userService;
  private final JwtUtil jwt;

  @PostMapping("/register")
  public ResponseEntity<?> register(@RequestBody @Valid RegisterRequest req) {
    userService.register(req.username(), req.password()); // ← 여기서 DB 저장
    return ResponseEntity.ok("가입 성공");
  }

  @PostMapping("/login")
  public ResponseEntity<?> login(@RequestBody @Valid LoginRequest req) {
    boolean ok = userService.verify(req.username(), req.password());
    if (!ok) return ResponseEntity.status(401).body("아이디/비밀번호 불일치");
    return ResponseEntity.ok(new TokenResponse(jwt.generate(req.username())));
  }
}