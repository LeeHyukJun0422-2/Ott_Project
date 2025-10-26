package com.ott.web.service;

import com.ott.web.dto.ReviewDto;
import com.ott.web.dto.Review;
import com.ott.web.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepo;

    public ReviewDto.Response add(String username, ReviewDto.Create req) {
        Review review = Review.builder()
                .contentId(req.contentId())
                .username(username)
                .rating(req.rating())
                .comment(req.comment())
                .build();

        Review saved = reviewRepo.save(review);
        return ReviewDto.Response.from(saved);
    }

    public List<ReviewDto.Response> list(Long contentId) {
        return reviewRepo.findByContentIdOrderByCreatedAtDesc(contentId).stream()
                .map(ReviewDto.Response::from)
                .toList();
    }
}
