const API_BASE = ""; // 같은 서버면 공백 유지
const TOKEN = localStorage.getItem("token");

export async function fetchReviews(contentId) {
  const res = await fetch(`${API_BASE}/api/review/list?contentId=${contentId}`);
  if (!res.ok) return [];
  return await res.json();
}

export async function postReview(contentId, rating, comment) {
  if (!TOKEN) {
    alert("로그인 후 이용 가능합니다.");
    return;
  }
  const res = await fetch(`${API_BASE}/api/review`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${TOKEN}`,
    },
    body: JSON.stringify({ contentId, rating, comment }),
  });
  return await res.json();
}
