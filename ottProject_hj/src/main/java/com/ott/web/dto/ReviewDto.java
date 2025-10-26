package com.ott.web.dto;

import com.ott.web.dto.Review;

import java.time.LocalDateTime;

public class ReviewDto {

    public record Create(Long contentId, int rating, String comment) {}

    public record Response(
            Long id,
            String username,
            int rating,
            String comment,
            LocalDateTime createdAt
    ) {
        public static Response from(Review r) {
            return new Response(
                    r.getId(),
                    r.getUsername(),
                    r.getRating(),
                    r.getComment(),
                    r.getCreatedAt()
            );
        }
    }
}
