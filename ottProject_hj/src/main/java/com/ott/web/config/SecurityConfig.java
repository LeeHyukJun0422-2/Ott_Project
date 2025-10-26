package com.ott.web.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;

import java.util.List;

@Configuration
public class SecurityConfig {

  private final JwtUtil jwtUtil;
  private final List<String> allowedOrigins;

  public SecurityConfig(JwtUtil jwtUtil,
                        @Value("${cors.allowed-origins[0]:http://localhost:5500}") String o1,
                        @Value("${cors.allowed-origins[1]:http://127.0.0.1:5500}") String o2,
                        @Value("${cors.allowed-origins[2]:http://localhost:5173}") String o3) {
    this.jwtUtil = jwtUtil;
    this.allowedOrigins = List.of(o1, o2, o3);
  }

  @Bean
  public org.springframework.security.crypto.password.PasswordEncoder passwordEncoder() {
    return new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder();
  }

  @Bean AuthenticationManager authenticationManager(AuthenticationConfiguration cfg) throws Exception {
    return cfg.getAuthenticationManager();
  }

  @Bean
  SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
    http
      .csrf(csrf -> csrf.disable())
      .cors(cors -> cors.configurationSource(corsSource()))
      .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
      .authorizeHttpRequests(reg -> reg
          .requestMatchers("/", "/index.html",
              "/favicon.ico",
              "/static/**", "/assets/**", "/images/**",
              "/css/**", "/js/**",
              "/style.css", "/app.js",
              "/game/**").permitAll()
          .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login").permitAll()
          .requestMatchers("/api/game/**").authenticated()
          .requestMatchers(HttpMethod.GET, "/api/game/leaderboard").permitAll()
          .anyRequest().authenticated()
      )
      .addFilterBefore(new JwtAuthFilter(jwtUtil),
          org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class);
    return http.build();
  }

  private CorsConfigurationSource corsSource() {
    var c = new CorsConfiguration();
    c.setAllowedOrigins(allowedOrigins);
    c.setAllowedMethods(List.of("GET","POST","PUT","DELETE","OPTIONS"));
    c.setAllowedHeaders(List.of("*"));
    c.setAllowCredentials(true);
    var s = new UrlBasedCorsConfigurationSource();
    s.registerCorsConfiguration("/**", c);
    return s;
  }
}