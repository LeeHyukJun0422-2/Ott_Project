package com.ott.web.config;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.security.Key;
import java.util.Date;
import java.util.Map;

@Component
public class JwtUtil {
  private final Key key;
  private final long expiryMs;

  public JwtUtil(
      @Value("${app.jwt.secret}") String secret,
      @Value("${app.jwt.expiry-seconds}") long expirySeconds
  ) {
    this.key = Keys.hmacShaKeyFor(secret.getBytes());
    this.expiryMs = expirySeconds * 1000L;
  }

  public String generate(String username) {
    var now = new Date();
    var exp = new Date(now.getTime() + expiryMs);
    return Jwts.builder()
        .setSubject(username)
        .setIssuedAt(now)
        .setExpiration(exp)
        .addClaims(Map.of("typ", "access"))
        .signWith(key, SignatureAlgorithm.HS256)
        .compact();
  }

  public String extractUsername(String token) {
    return parse(token).getBody().getSubject();
  }

  public boolean validate(String token) {
    try { parse(token); return true; }
    catch (JwtException | IllegalArgumentException e) { return false; }
  }

  private Jws<Claims> parse(String token) {
    return Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token);
  }
}
