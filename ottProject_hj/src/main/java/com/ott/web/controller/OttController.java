package com.ott.web.controller;

import com.ott.web.dto.OttDto.*;
import com.ott.web.service.OttService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/ott") @RequiredArgsConstructor
public class OttController {

  private final OttService ottService;

  @GetMapping("/list")
  public ResponseEntity<?> list() {
    return ResponseEntity.ok(ottService.list());
  }

  @PostMapping("/select")
  public ResponseEntity<?> select(@RequestBody SelectRequest req,
                                  @AuthenticationPrincipal String username) {
    return ResponseEntity.ok(new SelectionResult(username, req.id()));
  }
}