package com.ott.web.service;

import com.ott.web.dto.User;
import com.ott.web.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {
  private final UserRepository userRepository;
  private final PasswordEncoder passwordEncoder;

  public void register(String username, String rawPassword) {
    if (userRepository.existsByUsername(username)) {
      throw new IllegalArgumentException("이미 존재하는 아이디입니다.");
    }
    String hash = passwordEncoder.encode(rawPassword); // ← 해시화
    var user = User.builder()
        .username(username)
        .passwordHash(hash)
        .role("USER")
        .build();
    userRepository.save(user); // ← DB insert
  }

  public boolean verify(String username, String rawPassword) {
    var user = userRepository.findByUsername(username)
        .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 아이디입니다."));
    return passwordEncoder.matches(rawPassword, user.getPasswordHash());
  }

  public User load(String username) {
	  return userRepository.findByUsername(username)
	            .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));
	    }
  }