// score-api.js - shared helpers for score submit + leaderboard
(function(){
  const API_BASE = ""; // same origin
  function token(){ return localStorage.getItem("token") || ""; }
  async function submitScore(gameCode, score){
    if (!token()) return;
    try{
      const res = await fetch(`${API_BASE}/api/game/score`, {
        method: "POST",
        headers: {
          "Content-Type":"application/json",
          "Authorization": `Bearer ${token()}`
        },
        body: JSON.stringify({ gameCode, score })
      });
      if(!res.ok){ console.warn("[score-api] submit fail", res.status); return; }
      const data = await res.json();
      window.__lastScoreSubmit = data;
      return data;
    }catch(e){ console.warn("[score-api] error", e); }
  }
  async function fetchLeaderboard(gameCode, limit=10){
    const res = await fetch(`/api/game/leaderboard?gameCode=${encodeURIComponent(gameCode)}&limit=${limit}`);
    if(!res.ok) throw new Error("leaderboard fail");
    return res.json();
  }
  async function fetchMyBest(gameCode){
    if (!token()) return { gameCode, best:null, rank:null };
    const res = await fetch(`/api/game/score/me?gameCode=${encodeURIComponent(gameCode)}`, {
      headers: { "Authorization": `Bearer ${token()}` }
    });
    if(!res.ok) throw new Error("mybest fail");
    return res.json();
  }
  async function renderLeaderboardPanel(container, gameCode, limit=10){
    try{
      const [board, mine] = await Promise.all([fetchLeaderboard(gameCode, limit), fetchMyBest(gameCode)]);
      container.innerHTML = `
        <div class="leader-head">
          <h3>Leaderboard</h3>
          <div class="leader-me">
            ${mine && mine.best!=null ?
              `<span class="me-badge">My Best: <b>${mine.best}</b> · Rank <b>${mine.rank}</b></span>` :
              `<span class="me-badge muted">로그인하면 내 최고점이 표시돼요</span>`}
          </div>
        </div>
        <ol class="leader-list">
          ${board.top.map((e,i)=>`
            <li><span class="pos">${i+1}</span>
                <span class="name">${escapeHtml(e.username)}</span>
                <span class="score">${e.best}</span></li>`).join("")}
        </ol>
      `;
    }catch(e){
      console.warn("[leaderboard]", e);
      container.innerHTML = `<div class="muted">리더보드를 불러오지 못했어요.</div>`;
    }
  }
  function escapeHtml(s){ return String(s).replace(/[&<>\"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  window.submitScore = submitScore;
  window.fetchLeaderboard = fetchLeaderboard;
  window.fetchMyBest = fetchMyBest;
  window.renderLeaderboardPanel = renderLeaderboardPanel;
  window.token = token;
})();
