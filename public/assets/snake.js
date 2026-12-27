/* CODEMMO.VN — Rắn săn mồi (HTML5 Canvas, fixed-step loop, particles, WebAudio, i18n) */
(function () {
  'use strict';
  const C = window.CM, S = window.CMSite;
  document.getElementById('navSlot').innerHTML = S.nav('');
  S.mountAuth(document.getElementById('navAuth'));

  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const GRID = 24, CELL = canvas.width / GRID;
  const $ = (id) => document.getElementById(id);

  let snake, dir, nextDir, food, bonus, particles, score, best, level, wrap, sound, state;
  let last = 0, acc = 0, bonusTimer = 0;
  best = Number(localStorage.getItem('cm_snake_best') || 0);
  wrap = false; sound = true; state = 'ready';
  $('best').textContent = best;

  // WebAudio tiny synth (no external assets)
  let audio = null;
  function beep(freq, dur = 0.08, type = 'sine', vol = 0.08) {
    if (!sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
    } catch {}
  }

  function i18n() {
    const en = C.getLang() === 'en';
    $('lblScore').textContent = en ? 'Score' : 'Điểm';
    $('lblBest').textContent = en ? 'Best' : 'Kỷ lục';
    $('lblSpeed').textContent = en ? 'Speed' : 'Tốc độ';
    $('modeLbl').textContent = wrap ? (en ? 'Wrap' : 'Xuyên tường') : (en ? 'Walls' : 'Tường');
    $('pauseLbl').textContent = state === 'playing' ? (en ? 'Pause' : 'Tạm dừng') : (en ? 'Resume' : 'Tiếp tục');
    $('overlayTitle').textContent = state === 'over' ? (en ? 'Game Over' : 'Hết lượt rồi!')
      : state === 'paused' ? (en ? 'Paused' : 'Đang tạm dừng') : (en ? 'Ready to play?' : 'Sẵn sàng chơi?');
    $('overlayText').innerHTML = state === 'over'
      ? `${en ? 'Score' : 'Điểm'}: <b>${score}</b> · ${en ? 'Best' : 'Kỷ lục'}: <b>${best}</b>`
      : state === 'paused' ? (en ? 'Press Space to continue' : 'Nhấn Space để tiếp tục')
      : (en ? 'Press <span class="key">Space</span> or tap Start' : 'Nhấn <span class="key">Space</span> hoặc bấm nút bên dưới để bắt đầu');
    $('startBtn').textContent = state === 'over' ? (en ? 'Play again' : 'Chơi lại')
      : state === 'paused' ? (en ? 'Continue' : 'Tiếp tục') : (en ? 'Start' : 'Bắt đầu');
    $('hint').innerHTML = en
      ? 'Controls: <span class="key">↑</span> <span class="key">↓</span> <span class="key">←</span> <span class="key">→</span> / <span class="key">WASD</span> · <span class="key">Space</span> pause · swipe on mobile'
      : 'Điều khiển: <span class="key">↑</span> <span class="key">↓</span> <span class="key">←</span> <span class="key">→</span> / <span class="key">WASD</span> · <span class="key">Space</span> tạm dừng · vuốt trên mobile';
    $('rules').innerHTML = en
      ? '<li>Eat <b class="text-warning">orange food</b> to score.</li><li>Rare <b class="text-info">golden food</b> gives <b>+30</b> but disappears fast.</li><li>Speed increases as you grow — avoid your own tail!</li><li>Toggle <b>Wrap</b> to pass through walls.</li>'
      : '<li>Điều khiển rắn đi ăn <b class="text-warning">mồi cam</b> để tăng điểm.</li><li><b class="text-info">Mồi vàng</b> hiếm hơn, cộng <b>+30</b> điểm nhưng biến mất nhanh.</li><li>Ăn càng nhiều, tốc độ càng tăng — cẩn thận đuôi của chính mình!</li><li>Bật chế độ <b>Xuyên tường</b> nếu muốn đi xuyên qua viền bàn cờ.</li>';
  }

  function randCell() {
    for (let i = 0; i < 400; i++) {
      const p = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
      if (!snake.some((s) => s.x === p.x && s.y === p.y) && (!food || food.x !== p.x || food.y !== p.y)) return p;
    }
    return { x: 0, y: 0 };
  }
  function burst(cell, color, count = 12) {
    const cx = (cell.x + .5) * CELL, cy = (cell.y + .5) * CELL;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 3.2;
      particles.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color });
    }
  }
  function reset() {
    snake = [{ x: 12, y: 12 }, { x: 11, y: 12 }, { x: 10, y: 12 }];
    dir = { x: 1, y: 0 }; nextDir = null; score = 0; level = 1; bonus = null; bonusTimer = 0;
    particles = []; food = randCell(); state = 'playing'; acc = 0; last = 0;
    $('score').textContent = '0'; $('speedLbl').textContent = '1';
    $('overlay').classList.add('hidden'); i18n(); beep(520, .1, 'triangle');
  }
  function setDir(d) {
    if (state === 'ready' || state === 'over') reset();
    if (state !== 'playing') return;
    if (nextDir && nextDir.x === -d.x && nextDir.y === -d.y) return;
    if (d.x === -dir.x && d.y === -dir.y) return;
    nextDir = d;
  }
  function step() {
    if (nextDir) { dir = nextDir; nextDir = null; }
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (wrap) { head.x = (head.x + GRID) % GRID; head.y = (head.y + GRID) % GRID; }
    else if (head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID) return gameOver();
    if (snake.slice(0, -1).some((s) => s.x === head.x && s.y === head.y)) return gameOver();

    snake.unshift(head);
    let ate = false;
    if (food && head.x === food.x && head.y === food.y) {
      score += 10; burst(food, '#fd8438'); beep(720, .09, 'sine', .1); ate = true;
      food = randCell();
      if (score % 50 === 0) {
        level = Math.min(8, Math.floor(score / 50) + 1);
        $('speedLbl').textContent = level;
        bonus = randCell(); bonusTimer = Date.now() + 7000;
        beep(880, .12, 'triangle', .09);
      }
    } else if (bonus && head.x === bonus.x && head.y === bonus.y) {
      score += 30; burst(bonus, '#ffd54f', 20); beep(1040, .16, 'triangle', .12); ate = true;
      bonus = null; bonusTimer = 0;
    }
    if (!ate) snake.pop();
    if (score > best) { best = score; localStorage.setItem('cm_snake_best', best); $('best').textContent = best; }
    $('score').textContent = score;
  }
  function gameOver() {
    state = 'over'; burst(snake[0], '#ff5252', 26);
    beep(180, .35, 'sawtooth', .1);
    $('overlay').classList.remove('hidden'); i18n();
    if (score > 0) Swal.fire({ toast: true, position: 'top-end', icon: 'warning',
      title: C.getLang() === 'en' ? `Score ${score}` : `Điểm ${score}`, showConfirmButton: false, timer: 2200 });
  }
  function togglePause() {
    if (state === 'playing') { state = 'paused'; $('overlay').classList.remove('hidden'); }
    else if (state === 'paused') { state = 'playing'; $('overlay').classList.add('hidden'); last = 0; }
    else reset();
    i18n();
  }

  function draw() {
    // background grid
    ctx.fillStyle = '#0b111d'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.lineWidth = 1;
    for (let i = 1; i < GRID; i++) {
      ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, canvas.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(canvas.width, i * CELL); ctx.stroke();
    }
    // food
    if (food) {
      const fx = (food.x + .5) * CELL, fy = (food.y + .5) * CELL;
      ctx.save(); ctx.shadowColor = '#fd8438'; ctx.shadowBlur = 16;
      ctx.fillStyle = '#fd8438'; ctx.beginPath(); ctx.arc(fx, fy, CELL * .34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3e8'; ctx.beginPath(); ctx.arc(fx - 3, fy - 3, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (bonus) {
      const bx = (bonus.x + .5) * CELL, by = (bonus.y + .5) * CELL, pulse = 1 + Math.sin(Date.now() / 120) * .12;
      ctx.save(); ctx.shadowColor = '#ffd54f'; ctx.shadowBlur = 20;
      ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(bx, by, CELL * .36 * pulse, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // snake
    snake.forEach((s, i) => {
      const t = i / Math.max(1, snake.length - 1);
      const g = ctx.createLinearGradient(s.x * CELL, s.y * CELL, (s.x + 1) * CELL, (s.y + 1) * CELL);
      g.addColorStop(0, i === 0 ? '#ffb26b' : '#fd8438');
      g.addColorStop(1, i === 0 ? '#fd8438' : `hsl(${22 - t * 8}, 82%, ${52 - t * 16}%)`);
      ctx.save(); ctx.shadowColor = 'rgba(253,132,56,.45)'; ctx.shadowBlur = i === 0 ? 14 : 6;
      ctx.fillStyle = g;
      const pad = i === 0 ? 1.5 : 2.5;
      ctx.beginPath(); ctx.roundRect(s.x * CELL + pad, s.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 6); ctx.fill();
      ctx.restore();
      if (i === 0) {
        ctx.fillStyle = '#101826';
        const ex = (s.x + .5) * CELL + dir.x * 4, ey = (s.y + .5) * CELL + dir.y * 4;
        ctx.beginPath(); ctx.arc(ex - dir.y * 4, ey + dir.x * 4, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ex + dir.y * 4, ey - dir.x * 4, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    });
    // particles
    particles = particles.filter((p) => p.life > 0);
    particles.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.life -= .028;
      ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  function loop(ts) {
    if (!last) last = ts;
    const dt = Math.min(100, ts - last); last = ts;
    if (state === 'playing') {
      acc += dt;
      const interval = Math.max(65, 150 - (level - 1) * 11);
      while (acc >= interval) { acc -= interval; step(); if (state !== 'playing') break; }
      if (bonus && Date.now() > bonusTimer) bonus = null;
    }
    draw(); requestAnimationFrame(loop);
  }

  const KEYMAP = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
  };
  const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') { e.preventDefault(); togglePause(); return; }
    const k = KEYMAP[e.key];
    if (k) { e.preventDefault(); setDir(DIRS[k]); }
  });
  document.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => setDir(DIRS[b.dataset.dir])));
  let touch = null;
  canvas.addEventListener('touchstart', (e) => { touch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  canvas.addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) setDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? DIRS.right : DIRS.left) : (dy > 0 ? DIRS.down : DIRS.up));
    touch = null;
  }, { passive: true });

  $('startBtn').addEventListener('click', () => { if (state === 'paused') togglePause(); else reset(); });
  $('pauseBtn').addEventListener('click', togglePause);
  $('restartBtn').addEventListener('click', reset);
  $('modeBtn').addEventListener('click', () => { wrap = !wrap; i18n(); C.toast(wrap ? 'Xuyên tường: BẬT' : 'Tường: BẬT', 'info'); });
  $('soundBtn').addEventListener('click', () => { sound = !sound; $('soundBtn').innerHTML = sound ? '<i class="ti ti-volume"></i>' : '<i class="ti ti-volume-off"></i>'; });
  C.bindLang(() => i18n());
  reset(); state = 'ready'; $('overlay').classList.remove('hidden'); i18n();
  requestAnimationFrame(loop);
})();
