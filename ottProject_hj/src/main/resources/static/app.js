// === Config & State ===
const API = "http://localhost:8080";
const who = document.getElementById("who");
const rowsEl = document.getElementById("rows");
const emptyState = document.getElementById("emptyState");

function token() { return localStorage.getItem("token") || ""; }
function setUser(name, t) {
  if (typeof t === "string") localStorage.setItem("token", t);
  if (t === "") localStorage.removeItem("token");
  if (typeof name === "string") localStorage.setItem("username", name);
  who.textContent = localStorage.getItem("username") || "비로그인";
}
setUser(localStorage.getItem("username") || "", token());
updateAuthUI();
// === Auth Handlers ===
async function register() {
  const username = document.getElementById("regId").value.trim();
  const password = document.getElementById("regPw").value.trim();
  if (!username || !password) return alert("입력 누락");
  const res = await fetch(`${API}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) { alert(await res.text()); return; }
  alert("가입 성공. 로그인하세요.");
  bootstrap.Modal.getOrCreateInstance(document.getElementById('registerModal')).hide();
}

async function login() {
  const username = document.getElementById("loginId").value.trim();
  const password = document.getElementById("loginPw").value.trim();
  const res = await fetch(`${API}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) { alert("아이디나 패스워드가 틀렸습니다."); return; }
  const data = await res.json();
  setUser(username, data.token);
  bootstrap.Modal.getOrCreateInstance(document.getElementById('loginModal')).hide();
  updateAuthUI();
  await loadList();
}

function logout() {
  // ① 기존 처리 (토큰·이름 제거, 화면 비우기 등)
  setUser("", "");
  // 예시: rowsEl.innerHTML = ""; toggleEmpty(true); ...

  // ② ★ 여기 추가: 게임 하이스코어 로컬키 삭제
  clearGameHighscores();

  // ③ 기존 UI 갱신
  updateAuthUI?.();
  alert("로그아웃");
}

function gotoDetail(id) {
  if (!id) return;
  window.location.href = `/content-detail.html?id=${encodeURIComponent(id)}`;
}

// 공용 정리 함수 (파일 아무데나 상단에 선언해두면 됨)
function clearGameHighscores() {
  // 프로젝트에서 쓰는 키들 정확히 지우기
  localStorage.removeItem("colortiles_highscore");
  localStorage.removeItem("fruitbox_highscore");  // apple 게임
}

document.getElementById("registerBtn").onclick = register;
document.getElementById("loginBtn").onclick = login;
document.getElementById("logoutBtn").onclick = logout;

document.getElementById("hero-play").onclick = () => alert("재생은 데모 동작입니다");
function hydrateHero(item) {
  const media = document.querySelector(".hero-media");
  media.style.backgroundImage = `url('${posterUrl(item)}')`;
  document.getElementById("hero-title").textContent = item.title || "대표 콘텐츠";
  document.getElementById("hero-genre").textContent = `#${item.genre || "장르"}`;
  document.getElementById("hero-year").textContent = String(item.year || new Date().getFullYear());
  document.getElementById("hero-desc").textContent = item.desc || "콘텐츠를 탐색해보세요.";
  const rating = (item.rating ?? 4.7).toFixed(1);
  document.getElementById("hero-rating").textContent = `★ ${rating}`;

  // ✅ 히어로 '상세 정보' 버튼 연결
  const heroInfoBtn = document.getElementById("hero-info");
  if (heroInfoBtn) {
    heroInfoBtn.onclick = () => gotoDetail(item.id);
  }
}

// === UI Helpers ===
function toggleEmpty(show) {
  emptyState.classList.toggle("d-none", !show);
}

function posterUrl(it) {
  return it.imgUrl || `https://picsum.photos/seed/ott-${it.id || Math.random()}/400/600`;
}

function hydrateHero(item) {
  const media = document.querySelector(".hero-media");
  media.style.backgroundImage = `url('${posterUrl(item)}')`;
  document.getElementById("hero-title").textContent = item.title || "대표 콘텐츠";
  document.getElementById("hero-genre").textContent = `#${item.genre || "장르"}`;
  document.getElementById("hero-year").textContent = String(item.year || new Date().getFullYear());
  document.getElementById("hero-desc").textContent = item.desc || "콘텐츠를 탐색해보세요.";
  const rating = (item.rating ?? 4.7).toFixed(1);
  document.getElementById("hero-rating").textContent = `★ ${rating}`;
}

function groupBy(arr, key) {
  return arr.reduce((map, cur) => {
    const k = cur[key] || "기타";
    if (!map[k]) map[k] = [];
    map[k].push(cur);
    return map;
  }, {});
}

function buildRow(title, items) {
  const row = document.createElement("section");
  row.className = "row-rail edge-mask";
  const rowId = `row-${title.replace(/\s+/g, '-')}`;
  row.innerHTML = `
    <h3 class="row-title">${title}</h3>
    <button class="rail-arrow left" aria-label="왼쪽으로"><i class="bi bi-chevron-left"></i></button>
    <div class="rail" id="${rowId}"></div>
    <button class="rail-arrow right" aria-label="오른쪽으로"><i class="bi bi-chevron-right"></i></button>
  `;
  const rail = row.querySelector(".rail");

  // cards
  items.forEach(it => {
    const card = document.createElement("article");
    card.className = "poster skeleton";
    card.style.backgroundImage = `url('${posterUrl(it)}')`;

    // 👉 상세 페이지 이동을 위한 id 보존
    card.dataset.id = it.id;

    card.innerHTML = `
      <div class="overlay">
        <div class="title">${it.title || '제목없음'}</div>
        <div class="meta">#${it.genre || '장르'} • ${it.year || '연도'} • ★ ${(it.rating ?? 4.3)}</div>
        <div class="quick">
          <button class="btn-icon" title="재생"><i class="bi bi-play-fill"></i></button>
          <button class="btn-icon" title="좋아요"><i class="bi bi-hand-thumbs-up"></i></button>
          <button class="btn-icon" title="선택"><i class="bi bi-check2"></i></button>
        </div>
      </div>
    `;

    // ✅ 카드 클릭 → 상세 이동
    card.addEventListener('click', () => gotoDetail(it.id));
    card.style.cursor = 'pointer';

    // ✅ 퀵 액션 전파 막기 + 기존 기능 유지
    const [playBtn, likeBtn, selectBtn] = card.querySelectorAll('.btn-icon');

    playBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      alert('재생(데모)');
    });

    likeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const favs = new Set(JSON.parse(localStorage.getItem('favorites') || '[]'));
      if (favs.has(it.id)) favs.delete(it.id); else favs.add(it.id);
      localStorage.setItem('favorites', JSON.stringify([...favs]));
      likeBtn.classList.toggle('active');
    });

    selectBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      await selectItem(it.id); // (프로젝트에 이미 있는 선택 API 호출 유지)
    });

    rail.appendChild(card);
  });

  // arrows
  const left = row.querySelector('.rail-arrow.left');
  const right = row.querySelector('.rail-arrow.right');
  const scrollByAmount = () => Math.min(900, rail.clientWidth * 0.9);
  left.onclick = () => rail.scrollBy({ left: -scrollByAmount(), behavior: 'smooth' });
  right.onclick = () => rail.scrollBy({ left: scrollByAmount(), behavior: 'smooth' });

  return row;
}

// === Data ===
async function loadList() {
  rowsEl.innerHTML = "";
  if (!token()) { toggleEmpty(true); return; }
  toggleEmpty(false);

  const res = await fetch(`${API}/api/ott/list`, {
    headers: { "Authorization": `Bearer ${token()}` }
  });
  if (!res.ok) { rowsEl.innerHTML = `<div class="text-danger">불러오기 실패 (${res.status})</div>`; return; }
  const items = await res.json();
  if (!items || !items.length) { rowsEl.innerHTML = `<div class="text-secondary">표시할 항목이 없습니다.</div>`; return; }

  // hero
  hydrateHero(items[0]);

  // search filtering
  const search = document.getElementById('search');
  search.oninput = () => {
    const q = search.value.trim().toLowerCase();
    const filtered = !q ? items : items.filter(i =>
      (i.title || '').toLowerCase().includes(q) || (i.genre || '').toLowerCase().includes(q)
    );
    renderRows(filtered);
  };

  // first render
  renderRows(items);
}

function renderRows(items) {
  rowsEl.innerHTML = "";
  const byGenre = groupBy(items, 'genre');
  Object.entries(byGenre).forEach(([genre, list]) => {
    rowsEl.appendChild(buildRow(genre, list));
  });
}

async function selectItem(id) {
  const res = await fetch(`${API}/api/ott/select`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token()}` },
    body: JSON.stringify({ id })
  });
  if (!res.ok) { alert("선택 실패"); return; }
  const data = await res.json();
  alert(`선택 완료: ${data.username} → 콘텐츠 #${data.contentId}`);
}

// 로그인/회원가입 버튼 숨기고, 로그아웃 버튼 보여주기
function updateAuthUI() {
  const isLoggedIn = !!token();

  // 헤더/히어로에 있는 모달 트리거 버튼들(로그인/회원가입) 숨김/표시
  document.querySelectorAll('[data-bs-target="#loginModal"], [data-bs-target="#registerModal"]')
    .forEach(el => el.classList.toggle('d-none', isLoggedIn));

  // 로그아웃 버튼 표시/숨김
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.classList.toggle('d-none', !isLoggedIn);
}

// === Startup ===
window.addEventListener('scroll', () => {
  document.getElementById('topnav').classList.toggle('scrolled', window.scrollY > 16);
});

document.getElementById("refreshBtn")?.addEventListener('click', loadList);

loadList();
