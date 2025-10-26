(function(){
  // 보관된 최고점 표시 (키 이름은 각 게임 구현과 동일)
  const fruitBest = Number(localStorage.getItem('fruitbox_highscore')||0);
  const colorBest = Number(localStorage.getItem('colortiles_highscore')||0);
  const elFruit = document.getElementById('best-fruit');
  const elColor = document.getElementById('best-color');
  if(elFruit) elFruit.textContent = fruitBest ? String(fruitBest) : '—';
  if(elColor) elColor.textContent = colorBest ? String(colorBest) : '—';

  // 전체 카드 클릭 시 버튼과 동일 (접근성 유지 위해 기본 a 동작 사용)
  document.querySelectorAll('.card .play').forEach(btn=>{
    btn.addEventListener('click', (e)=>{
      // 부모 a의 href로 이동
      const a = e.currentTarget.closest('a.card');
      if(a){ e.preventDefault(); window.location.href = a.getAttribute('href'); }
    });
  });
})();