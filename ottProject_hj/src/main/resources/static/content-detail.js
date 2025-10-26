import { fetchReviews, postReview } from "./review-api.js";

document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(location.search);
  const contentId = params.get("id");

  const poster = document.getElementById("content-poster");
  const title = document.getElementById("content-title");
  const desc = document.getElementById("content-description");
  const list = document.getElementById("reviewList");

  // 예시용 더미 (나중에 백엔드 /api/ott/detail 로 교체)
  const dummy = {
    id: contentId,
    title: "기생충",
    description: "가난한 가족이 부자 집에 스며드는 이야기",
    poster: "/img/parasite.jpg",
  };

  poster.src = dummy.poster;
  title.textContent = dummy.title;
  desc.textContent = dummy.description;

  const reviews = await fetchReviews(contentId);
  renderReviews(reviews);

  document.getElementById("submitReview").addEventListener("click", async () => {
    const rating = parseInt(document.getElementById("rating").value);
    const comment = document.getElementById("comment").value.trim();

    if (!comment) return alert("한줄평을 입력해주세요");

    await postReview(contentId, rating, comment);
    const updated = await fetchReviews(contentId);
    renderReviews(updated);
    document.getElementById("comment").value = "";
  });

  function renderReviews(listData) {
    list.innerHTML = "";
    listData.forEach((r) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <div class="rating">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</div>
        <p>${r.comment}</p>
        <small>by ${r.username}</small>
      `;
      list.appendChild(li);
    });
  }
});
