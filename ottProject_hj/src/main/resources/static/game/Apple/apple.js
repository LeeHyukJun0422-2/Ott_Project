// =====================================
// game.js
// Save as: game.js
// =====================================
const ROWS = 10;     // 10 x 17
const COLS = 17;
const TIME_LIMIT_SEC = 120; // 2분
const API = ""; 
const token = () => localStorage.getItem("token") || "";
/**
 * 보드 데이터 규약
 * cell = { value: number (1..9, 시작 시 정해지고 절대 불변), weight: 0|1 }
 * - weight=1: 활성(합계 포함)
 * - weight=0: 비활성(이미 사용됨, 합계 미포함)
 */
let board = [];            // cell[][]
let score = 0;
let best = Number(localStorage.getItem('fruitbox_highscore') || 0);
let timeLeft = TIME_LIMIT_SEC; 
let timerId = null;
let paused = false;
let gameOver = false;

// Drag state
let dragging = false;
let startCell = null; // {r,c}
let hoverCell = null; // {r,c}

// DOM refs
const gridEl = document.getElementById('grid');
const selectionEl = document.getElementById('selection');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const timerEl = document.getElementById('timer');
const liveSumEl = document.getElementById('live-sum');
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
const randomApple = () => randInt(1,9);

function newBoard(){
  board = Array.from({length: ROWS}, () => Array.from({length: COLS}, () => ({ value: randomApple(), weight: 1 })));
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
  for(let r=0;r<ROWS;r++){
    for(let c=0;c<COLS;c++){
      const {value, weight} = board[r][c];
      const el = document.getElementById(cellId(r,c));
      el.textContent = String(value);
      el.dataset.value = String(value);
      el.classList.toggle('used', weight === 0);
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
  modalMsg.innerHTML = '드래그로 사각형을 그려 합이 <b>10</b>이 되면 점수를 얻습니다. 이미 사용된 타일(회색, 취소선)은 합계에 포함되지 않습니다.';
  btnPause.textContent = '계속하기';
}
function resumeGame(){
  paused = false; overlayEl.classList.remove('show'); btnPause.textContent='일시정지';
}

function endGame(){
  if (gameOver) return;
  gameOver = true; paused = true;

  // 과일게임은 fruitbox_highscore로 저장해야 함
  if (score > best) {
    best = score;
    localStorage.setItem('fruitbox_highscore', String(best));
  }
  bestEl.textContent = String(best);

  overlayEl.classList.add('show');
  modalTitle.textContent = '게임 종료';
  modalMsg.innerHTML = `최종 점수 <b>${score}</b>점. 다시 도전해볼까요?`;

  // 서버 저장도 'apple' 코드로 전송
  try {
    if (token()) {
      submitScore('apple', score).finally(() => {
        renderLeaderboardPanel('#leaderboard-panel','apple',10);
      });
    }
  } catch (e) {
    console.warn('[endGame] submitScore error', e);
  }
}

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
  if (token()) submitScore('apple', finalScore);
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
  timeLeft = TIME_LIMIT_SEC; updateTimerUI();
  gameOver = false; paused = false;
  overlayEl.classList.remove('show'); btnPause.textContent='일시정지';
  document.querySelectorAll('.cell').forEach(el=>{
    el.classList.remove('flash-wrong','selected','used');
    el.textContent = '';
    el.removeAttribute('data-value');
  });
  clearSelection();
  newBoard();
  renderBoard();
  startTimer();
}

// ====== Selection & Sum (활성 타일만) ======
function getCellFromPoint(clientX, clientY){
  const rect = gridEl.getBoundingClientRect();
  const x = clientX - rect.left; const y = clientY - rect.top;
  if(x < 0 || y < 0 || x > rect.width || y > rect.height) return null;
  const styles = getComputedStyle(gridEl);
  const gapX = parseFloat(styles.columnGap) || 0;
  const gapY = parseFloat(styles.rowGap) || 0;
  const cellW = (rect.width - (COLS - 1) * gapX) / COLS;
  const cellH = (rect.height - (ROWS - 1) * gapY) / ROWS;
  const stepX = cellW + gapX;
  const stepY = cellH + gapY;
  let c = Math.floor((x + gapX / 2) / stepX);
  let r = Math.floor((y + gapY / 2) / stepY);
  c = Math.min(COLS-1, Math.max(0, c));
  r = Math.min(ROWS-1, Math.max(0, r));
  return {r,c, rect, cw: cellW, ch: cellH, gapX, gapY};
}

function rectBetween(a,b){
  return { r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.max(a.r, b.r), c2: Math.max(a.c, b.c) };
}

function iterateRect(rect, fn){
  for(let r=rect.r1; r<=rect.r2; r++){
    for(let c=rect.c1; c<=rect.c2; c++) fn(r,c);
  }
}

function computeActiveSumAndList(box){
  let sum = 0; const activeCells=[];
  iterateRect(box, (r,c)=>{
    const cell = board[r][c];
    if(cell.weight === 1){ sum += cell.value; activeCells.push([r,c]); }
  });
  return { sum, activeCells };
}

function markSelection(a,b){
  const box = rectBetween(a,b);
  document.querySelectorAll('.cell.selected').forEach(el=>el.classList.remove('selected'));
  // 표시만 전체 선택(시각적 박스), 합계는 활성만 계산
  iterateRect(box, (r,c)=>{
    document.getElementById(cellId(r,c)).classList.add('selected');
  });

  const { sum } = computeActiveSumAndList(box);
  liveSumEl.textContent = String(sum);

  // Selection rectangle (gap & offsets)
  const gridRect = gridEl.getBoundingClientRect();
  const boardRect = gridEl.parentElement.getBoundingClientRect();
  const styles = getComputedStyle(gridEl);
  const gapX = parseFloat(styles.columnGap) || 0;
  const gapY = parseFloat(styles.rowGap) || 0;
  const cellW = (gridRect.width - (COLS - 1) * gapX) / COLS;
  const cellH = (gridRect.height - (ROWS - 1) * gapY) / ROWS;
  const offsetX = gridRect.left - boardRect.left;
  const offsetY = gridRect.top - boardRect.top;

  selectionEl.style.display = 'block';
  selectionEl.style.left = `${offsetX + box.c1 * (cellW + gapX) - 2}px`;
  selectionEl.style.top = `${offsetY + box.r1 * (cellH + gapY) - 2}px`;
  selectionEl.style.width = `${(box.c2 - box.c1 + 1) * cellW + (box.c2 - box.c1) * gapX}px`;
  selectionEl.style.height = `${(box.r2 - box.r1 + 1) * cellH + (box.r2 - box.r1) * gapY}px`;
}

function clearSelection(){
  document.querySelectorAll('.cell.selected').forEach(el=>el.classList.remove('selected'));
  selectionEl.style.display = 'none';
  liveSumEl.textContent = '0';
  startCell = hoverCell = null;
}

// ====== Finalize (합=10이면 weight->0, 값은 절대 변경X) ======
function finalizeSelection(a,b){
  const box = rectBetween(a,b);
  const { sum, activeCells } = computeActiveSumAndList(box);
  if(sum === 10 && activeCells.length >= 2){
    // 가중치 0으로 (영구 비활성) — 값(value)은 변경하지 않음
    for(const [r,c] of activeCells){ board[r][c].weight = 0; }
    score += activeCells.length; scoreEl.textContent = String(score);
    renderBoard();
  }else{
    for(const el of document.querySelectorAll('.cell.selected')){
      el.classList.add('flash-wrong'); setTimeout(()=>el.classList.remove('flash-wrong'), 260);
    }
  }
}

// ====== Input (mouse/touch) ======
function onPointerDown(e){
  if(paused || gameOver) return;
  const p = getPrimaryPoint(e);
  const cell = getCellFromPoint(p.x, p.y);
  if(!cell) return;
  dragging = true; startCell = {r:cell.r,c:cell.c}; hoverCell = {r:cell.r,c:cell.c};
  markSelection(startCell, hoverCell);
  e.preventDefault();
}
function onPointerMove(e){
  if(!dragging || paused || gameOver) return;
  const p = getPrimaryPoint(e);
  const cell = getCellFromPoint(p.x, p.y); if(!cell) return;
  hoverCell = {r:cell.r, c:cell.c};
  markSelection(startCell, hoverCell);
  e.preventDefault();
}
function onPointerUp(){
  if(!dragging) return; dragging = false;
  if(paused || gameOver){ clearSelection(); return; }
  finalizeSelection(startCell, hoverCell);
  clearSelection();
}

function getPrimaryPoint(e){
  if(e.touches && e.touches[0]) return {x:e.touches[0].clientX, y:e.touches[0].clientY};
  if(e.changedTouches && e.changedTouches[0]) return {x:e.changedTouches[0].clientX, y:e.changedTouches[0].clientY};
  return {x:e.clientX, y:e.clientY};
}

// ====== Bindings ======
gridEl.addEventListener('mousedown', onPointerDown);
gridEl.addEventListener('mousemove', onPointerMove);
window.addEventListener('mouseup', onPointerUp);

gridEl.addEventListener('touchstart', onPointerDown, {passive:false});
gridEl.addEventListener('touchmove', onPointerMove, {passive:false});
gridEl.addEventListener('touchend', onPointerUp, {passive:false});

btnRestart.addEventListener('click', resetGame);
btnModalRestart.addEventListener('click', ()=>{ overlayEl.classList.remove('show'); resetGame(); });
btnPause.addEventListener('click', ()=>{ paused ? resumeGame() : pauseGame(); });
btnResume.addEventListener('click', ()=> resumeGame());
btnHelp.addEventListener('click', ()=>{
  pauseGame();
  modalTitle.textContent = '도움말';
  modalMsg.innerHTML = '드래그로 사각형을 그려 <b>활성(가중치=1)</b> 타일들의 합이 정확히 <b>10</b>이 되면, 해당 타일은 가중치가 0으로 바뀌며(회색/취소선) 새 게임 전까지 합계에 포함되지 않습니다. 숫자 값은 게임 시작 후 절대 변경되지 않습니다.';
});

window.addEventListener('keydown', (e)=>{
  if(e.key === 'Escape'){ paused ? resumeGame() : pauseGame(); }
  if(e.key.toLowerCase() === 'r'){ resetGame(); }
});

// ====== Init ======
(function init(){
  newBoard(); renderBoard(); updateTimerUI(); startTimer();
  renderLeaderboardPanel('#leaderboard-panel','apple',10);
  syncMyBest();
})();