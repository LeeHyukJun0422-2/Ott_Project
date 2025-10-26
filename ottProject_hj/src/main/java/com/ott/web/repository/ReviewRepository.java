package com.ott.web.repository;

import com.ott.web.dto.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByContentIdOrderByCreatedAtDesc(Long contentId);
}
