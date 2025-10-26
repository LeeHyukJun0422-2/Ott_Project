// =====================================
// game.js
// Save as: game.js
// =====================================
const ROWS = 10;     // 보드 크기
const COLS = 20;
const COLORS = 6;    // 색상 수 (1..6)
const FILL_RATIO = 0.72; // 초기 채움 비율 (나머지는 빈 칸)
const TIME_LIMIT_SEC = 120; // 2분
const PENALTY_SEC = 10;     // 실패 패널티
const API = ""; // same-origin 사용
const token = () => localStorage.getItem("token") || "";

/**
 * 보드 데이터 규약
 * cell = { color: 0|null }  // 1..COLORS (고정), null=빈칸
 * - color는 게임 시작 시 정해지고 **절대 변경되지 않음**
 * - 타일 제거는 color=null 로만 표시 (이후 합/판정에서 제외)
 */
let board = [];            // cell[][]
let score = 0;
let penaltyCount = 0;
let best = Number(localStorage.getItem('colortiles_highscore') || 0);
let timeLeft = TIME_LIMIT_SEC; 
let timerId = null;
let paused = false;
let gameOver = false;

// Hover preview state
let hoverRC = null;        // {r,c} 빈 칸에만 적용

// DOM refs
const gridEl = document.getElementById('grid');
const scoreEl = document.getElementById('score');
const penaltyEl = document.getElementById('penalty');
const bestEl = document.getElementById('best');
const timerEl = document.getElementById('timer');
const overlayEl = document.getElementById('overlay');
const modalTitle = document.getElementById('modal-title');
const modalMsg = document.getElementById('modal-msg');
const btnRestart = document.getElementById('restart');
const btnPause = document.getElementById('pause');
const btnHelp = document.getElementById('help');
const btnResume = document.getElementById('resume');
const btnModalRestart = document.getElementById('modal-restart');

bestEl.textContent = String(best);

// ====== Utils ======
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min; // [min,max]
const randomColor = () => randInt(1, COLORS);

function newBoard(){
  board = Array.from({length: ROWS}, () => Array.from({length: COLS}, () => ({
    color: Math.random() < FILL_RATIO ? randomColor() : null
  })));
}

function cellId(r,c){ return `r${r}c${c}` }

function renderBoard(){
  gridEl.style.setProperty('--rows', ROWS);
  gridEl.style.setProperty('--cols', COLS);
  if(!gridEl.children.length){
    for(let r=0;r<ROWS;r++){
      for(let c=0;c<COLS;c++){
        const div = document.createElement('div');
        div.className = 'cell';
        div.id = cellId(r,c);
        div.dataset.r = r;
        div.dataset.c = c;
        gridEl.appendChild(div);
      }
    }
  }
  clearPreviews();
  for(let r=0;r<ROWS;r++){
    for(let c=0;c<COLS;c++){
      const {color} = board[r][c];
      const el = document.getElementById(cellId(r,c));
      el.className = 'cell ' + (color ? `tile c${color}` : 'empty');
      el.textContent = color ? '' : '';
    }
  }
}

function formatTime(sec){
  const m = Math.floor(sec/60).toString().padStart(2,'0');
  const s = Math.floor(sec%60).toString().padStart(2,'0');
  return `${m}:${s}`;
}

function updateTimerUI(){
  timerEl.textContent = formatTime(timeLeft);
  timerEl.classList.remove('low','critical');
  if(timeLeft <= 20) timerEl.classList.add('critical');
  else if(timeLeft <= 45) timerEl.classList.add('low');
}

function startTimer(){
  clearInterval(timerId);
  timerId = setInterval(()=>{
    if(paused || gameOver) return;
    timeLeft -= 1; updateTimerUI();
    if(timeLeft <= 0){
      timeLeft = 0; updateTimerUI();
      endGame();
    }
  }, 1000);
}

function pauseGame(){
  if(gameOver) return;
  paused = true; 
  overlayEl.classList.add('show');
  modalTitle.textContent = '일시정지';
  modalMsg.innerHTML = '빈 칸을 클릭해 네 방향 가장 가까운 타일의 색을 비교합니다. 같은 색이 2개 이상이면 모두 획득, 실패 시 −10초.';
  btnPause.textContent = '계속하기';
}
function resumeGame(){
  paused = false; overlayEl.classList.remove('show'); btnPause.textContent='일시정지';
}

function endGame(){
  if (gameOver) return;              // 중복 방지
  gameOver = true;
  paused = true;

  // 로컬 최고점 갱신
  if (score > best) {
    best = score;
    localStorage.setItem('colortiles_highscore', String(best));
  }
  bestEl.textContent = String(best);

  //  오버레이 먼저 띄우기(서버 전송 실패해도 UX 유지)
  overlayEl.classList.add('show');
  modalTitle.textContent = '게임 종료';
  modalMsg.innerHTML = `최종 점수 <b>${score}</b>점 (패널티 ${penaltyCount}회). 다시 도전해볼까요?`;

  // 서버 제출/리더보드 갱신은 안전하게
   try {
     if (typeof submitScore === 'function') {
        submitScore('colortiles', score).finally(() => {
        renderLeaderboardPanel('#leaderboard-panel','colortiles',10);
      });
     }
   } catch (e) {
     console.warn('[endGame] submitScore error', e);
   }
}

async function submitScore(gameCode, score){
  const res = await fetch(`${API}/api/game/score`, {
    method: 'POST',
    headers: {
      'Content-Type':'application/json',
      'Authorization': `Bearer ${token()}`
    },
    body: JSON.stringify({ gameCode, score })
  });
  if(!res.ok) return;
  const data = await res.json(); // {gameCode, best, updated, rank}
  // UI 반영(알림/배지 등)
  const msg = data.updated ? `최고점 갱신! ${data.best}점 (랭크 ${data.rank})`
                           : `내 최고점 ${data.best}점 (랭크 ${data.rank})`;
  console.log(msg);
}

// 예: 게임 끝났을 때
function onGameOver(finalScore){
  if (token()) submitScore('colortiles', finalScore);
  // 로그인 안 되어 있으면 저장 생략(UX에 맞게 안내)
}

async function loadLeaderboard(gameCode){
  const res = await fetch(`${API}/api/game/leaderboard?gameCode=${encodeURIComponent(gameCode)}&limit=10`);
  const data = await res.json(); // {gameCode, top:[{username,best}]}
  // data.top 렌더링
}

async function loadMyBest(gameCode){
  const res = await fetch(`${API}/api/game/score/me?gameCode=${encodeURIComponent(gameCode)}`, {
    headers: { 'Authorization': `Bearer ${token()}` }
  });
  const data = await res.json(); // {best, rank}
  // 표시
}

function resetGame(){
  score = 0; scoreEl.textContent = '0';
  penaltyCount = 0; penaltyEl.textContent = '0';
  timeLeft = TIME_LIMIT_SEC; updateTimerUI();
  gameOver = false; paused = false;
  overlayEl.classList.remove('show'); btnPause.textContent='일시정지';
  newBoard();
  renderBoard();
  startTimer();
}

// ====== Core Mechanics ======
function nearestInDirection(r, c, dr, dc){
  let nr = r + dr, nc = c + dc;
  while(nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS){
    const col = board[nr][nc].color;
    if(col){ return { r: nr, c: nc, color: col }; }
    nr += dr; nc += dc;
  }
  return null;
}

function getNearestSet(r,c){
  // 빈 칸에서만 호출
  const hits = [];
  const up = nearestInDirection(r,c,-1,0);   if(up) hits.push(up);
  const down = nearestInDirection(r,c,1,0);  if(down) hits.push(down);
  const left = nearestInDirection(r,c,0,-1); if(left) hits.push(left);
  const right = nearestInDirection(r,c,0,1); if(right) hits.push(right);
  return hits; // 0..4
}

function computeWinnersFromHits(hits){
  // 같은 색이 2개 이상인 모든 색을 정답으로 취급
  const freq = new Map();
  for(const h of hits){ freq.set(h.color, (freq.get(h.color)||0) + 1); }
  const winningColors = new Set([...freq.entries()].filter(([,n])=> n>=2).map(([c])=>c));
  return hits.filter(h => winningColors.has(h.color));
}

function clearPreviews(){
  document.querySelectorAll('.cell.preview').forEach(el=>el.classList.remove('preview'));
}

function showPreview(r,c){
  clearPreviews();
  if(board[r][c].color !== null) return; // 빈칸 아니면 미리보기 없음
  const hits = getNearestSet(r,c);
  const wins = computeWinnersFromHits(hits);
  for(const h of wins){ document.getElementById(cellId(h.r,h.c)).classList.add('preview'); }
}

function applyPenalty(){
  penaltyCount += 1; penaltyEl.textContent = String(penaltyCount);
  timeLeft = Math.max(0, timeLeft - PENALTY_SEC);
  updateTimerUI();
  timerEl.classList.add('penal'); setTimeout(()=>timerEl.classList.remove('penal'), 600);
}

function captureTiles(winners){
  // color를 null로 — 즉시 논리 제거 (이후 어떤 계산에도 포함되지 않음)
  for(const h of winners){
    board[h.r][h.c].color = null;
    const el = document.getElementById(cellId(h.r,h.c));
    el.classList.add('hit');
  }
  score += winners.length; scoreEl.textContent = String(score);
  // 재렌더 — 값은 생성 시 고정, 제거만 표시
  setTimeout(()=> renderBoard(), 180);
}

// ====== Events ======
function onCellEnter(e){
  if(paused || gameOver) return;
  const t = e.target.closest('.cell'); if(!t) return;
  const r = +t.dataset.r, c = +t.dataset.c;
  hoverRC = {r,c};
  showPreview(r,c);
}
function onCellLeave(){ hoverRC = null; clearPreviews(); }

function onCellClick(e){
  if(paused || gameOver) return;
  const t = e.target.closest('.cell'); if(!t) return;
  const r = +t.dataset.r, c = +t.dataset.c;
  if(board[r][c].color !== null){
    // 타일 클릭은 무효
    t.classList.add('hit'); setTimeout(()=>t.classList.remove('hit'), 120);
    return;
  }
  const hits = getNearestSet(r,c);
  const winners = computeWinnersFromHits(hits);
  if(winners.length){ captureTiles(winners); }
  else{ applyPenalty(); }
}

// Bindings
gridEl.addEventListener('mouseover', onCellEnter);
gridEl.addEventListener('mouseout', onCellLeave);
gridEl.addEventListener('click', onCellClick);

btnRestart.addEventListener('click', resetGame);
btnModalRestart.addEventListener('click', ()=>{ overlayEl.classList.remove('show'); resetGame(); });
btnPause.addEventListener('click', ()=>{ paused ? resumeGame() : pauseGame(); });
btnResume.addEventListener('click', ()=> resumeGame());
btnHelp.addEventListener('click', ()=>{
  pauseGame();
  modalTitle.textContent = '도움말';
  modalMsg.innerHTML = '빈 칸을 클릭해 네 방향 가장 가까운 타일의 색을 확인합니다. 같은 색이 2개 이상이면 모두 획득합니다. 실패 시 −10초.';
});

window.addEventListener('keydown', (e)=>{
  if(e.key === 'Escape'){ paused ? resumeGame() : pauseGame(); }
  if(e.key.toLowerCase() === 'r'){ resetGame(); }
});

// 리더보드 그리기
async function renderLeaderboardPanel(container, gameCode='colortiles', limit=10){
  const el = typeof container === 'string' ? document.querySelector(container) : container;
  if(!el) return;
  try{
    const res = await fetch(`${API}/api/game/leaderboard?gameCode=${encodeURIComponent(gameCode)}&limit=${limit}`);
    if(!res.ok) throw 0;
    const data = await res.json(); // { gameCode, top: [{username,best}] }
    el.innerHTML = `
      <div class="leader-head">
        <h3>Leaderboard</h3>
      </div>
      <ol class="leader-list">
        ${data.top.map((e,i)=>`
          <li>
            <span class="pos">${i+1}</span>
            <span class="name">${e.username}</span>
            <span class="score">${e.best}</span>
          </li>`).join('')}
      </ol>`;
  }catch(_){
    el.innerHTML = `<div class="muted">리더보드를 불러오지 못했어요.</div>`;
  }
}

// 서버의 내 최고점으로 상단 “최고” 보정
async function syncMyBest(){
  if(!token()) return;
  try{
    const res = await fetch(`${API}/api/game/score/me?gameCode=colortiles`, {
      headers: { Authorization: `Bearer ${token()}` }
    });
    if(!res.ok) return;
    const d = await res.json(); // {best, rank}
    if(d && d.best != null){
      best = Math.max(best, d.best);
      bestEl.textContent = String(best);
      localStorage.setItem('colortiles_highscore', String(best));
    }
  }catch(_){}
}

// ====== Init ======
(function init(){
  newBoard(); renderBoard(); updateTimerUI(); startTimer();
  // 페이지 진입 시 서버값으로 동기화 + 리더보드 표시
  renderLeaderboardPanel('#leaderboard-panel','colortiles',10);
  syncMyBest();
  })();

