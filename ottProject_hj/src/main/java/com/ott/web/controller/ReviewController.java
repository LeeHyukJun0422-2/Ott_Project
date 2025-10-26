package com.ott.web.controller;

import com.ott.web.dto.ReviewDto;
import com.ott.web.service.ReviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/review")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @PostMapping
    public ResponseEntity<ReviewDto.Response> add(
            @AuthenticationPrincipal String username,
            @RequestBody ReviewDto.Create req) {
        return ResponseEntity.ok(reviewService.add(username, req));
    }

    @GetMapping("/list")
    public ResponseEntity<List<ReviewDto.Response>> list(@RequestParam Long contentId) {
        return ResponseEntity.ok(reviewService.list(contentId));
    }
}
