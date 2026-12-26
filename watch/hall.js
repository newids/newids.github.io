/* 상영관: 휜 벽을 돌리고, 정면에 온 미션의 자료를 아래에 보여 준다.
   스크립트가 없으면 B5-1 이 정면인 채로 멈춰 있고, 화면은 모두 링크로 동작한다. */
(function () {
  'use strict';
  var wall = document.querySelector('.wall'), hall = document.querySelector('.hall');
  var cols = Array.from(wall.querySelectorAll('.col'));
  var title = hall.querySelector('.now__title'), kinds = hall.querySelector('.now__kinds');
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var LAST = cols.length - 1, START = 8, STIFF = 90, DAMP = 17; // 살짝 지나쳤다가 돌아오는 스프링
  var at = START, speed = 0, goal = START, front = -1, ticking = false, before = 0, held = null, moved = false;

  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function hue(el) { return el.style.getPropertyValue('--h').trim(); }
  function light(screen) {
    wall.querySelectorAll('.is-on').forEach(function (s) { s.classList.remove('is-on'); });
    if (!screen) return;
    screen.classList.add('is-on');
    hall.style.setProperty('--h', hue(screen));
  }
  function announce(i, from) {
    if (i === front) return;
    front = i;
    var card = document.getElementById('m-' + cols[i].querySelector('.scr').dataset.open.split('/')[0]);
    title.querySelector('b').textContent = card.querySelector('.card__top b').textContent;
    title.querySelector('span').textContent = card.querySelector('h3').textContent;
    kinds.replaceChildren.apply(kinds, Array.from(card.querySelectorAll('.kind')).map(function (k) { return k.cloneNode(true); }));
    light(cols[i].querySelector('.scr'));
    // vertical-word-roll-blur-cycle: 도는 방향으로 제목이 굴러 들어온다
    if (!calm.matches && from) title.animate([{ transform: 'translateX(' + from * 34 + 'px)', opacity: 0, filter: 'blur(5px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
  function draw() {
    wall.style.setProperty('--a', at.toFixed(4));
    announce(clamp(Math.round(at), 0, LAST), Math.sign(speed) || 1);
  }
  function tick(now) {
    var dt = Math.min(0.032, (now - before) / 1000 || 0.016);
    before = now;
    if (!held) {
      speed += (STIFF * (goal - at) - DAMP * speed) * dt;
      at += speed * dt;
      if (Math.abs(goal - at) < 0.001 && Math.abs(speed) < 0.01) { at = goal; speed = 0; ticking = false; }
    }
    draw();
    if (ticking) requestAnimationFrame(tick);
  }
  function turnTo(i) {
    goal = clamp(i, 0, LAST);
    if (calm.matches) { at = goal; speed = 0; draw(); return; }
    if (!ticking) { ticking = true; before = performance.now(); requestAnimationFrame(tick); }
  }

  hall.querySelectorAll('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () { turnTo(Math.round(goal) + Number(b.dataset.step)); });
  });

  /* 끌어서 돌리기: 손을 떼면 속도를 이어받아 가까운 열에 멈춘다 */
  wall.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    held = { x: e.clientX, at: at, lastX: e.clientX, lastT: e.timeStamp, id: e.pointerId };
    moved = false;
  });
  addEventListener('pointermove', function (e) {
    if (!held || e.pointerId !== held.id) return;
    var width = cols[0].offsetWidth * 1.1;
    if (!moved && Math.abs(e.clientX - held.x) < 6) return;
    if (!moved) { moved = true; wall.classList.add('is-held'); wall.setPointerCapture(held.id); }
    var next = held.at - (e.clientX - held.x) / width;
    at = clamp(next, -0.4, LAST + 0.4);
    var dt = (e.timeStamp - held.lastT) / 1000;
    if (dt > 0) speed = clamp(-(e.clientX - held.lastX) / width / dt, -14, 14);
    held.lastX = e.clientX; held.lastT = e.timeStamp;
    draw();
  });
  function release() {
    if (!held) return;
    held = null;
    wall.classList.remove('is-held');
    if (moved) turnTo(Math.round(at + speed * 0.18));
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  wall.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);

  /* 포인터를 올린 화면에 불이 들어온다 */
  wall.addEventListener('pointerover', function (e) {
    var screen = e.target.closest('a.scr');
    if (screen && !held) light(screen);
  });
  wall.addEventListener('pointerleave', function () { if (front >= 0) light(cols[front].querySelector('.scr')); });

  /* 개관: 첫 미션부터 훑고 지나가며 화면이 하나씩 켜진다 */
  draw();
  if (calm.matches || !('animate' in Element.prototype) || location.hash) return;
  at = 2; goal = START; speed = 0;
  cols.forEach(function (col, c) {
    col.querySelectorAll('.scr').forEach(function (screen, row) {
      screen.animate([
        { clipPath: 'inset(49.5% 0 49.5% 0)', filter: 'brightness(5)', opacity: 0 },
        { clipPath: 'inset(49% 0 49% 0)', filter: 'brightness(5)', opacity: 1, offset: 0.25 },
        { clipPath: 'inset(0 0 0 0)', filter: 'brightness(1.8)', opacity: 1, offset: 0.6 },
        { clipPath: 'inset(0 0 0 0)', filter: 'brightness(1)', opacity: 1 }
      ], { duration: 620, delay: 150 + Math.abs(c - 2) * 85 + row * 110, easing: 'ease-out', fill: 'backwards' });
    });
  });
  hall.querySelector('.hall__beam').animate([{ opacity: 0 }, { opacity: 0.7, offset: 0.2 }, { opacity: 0.2, offset: 0.3 }, { opacity: 1 }], { duration: 1100 });
  draw();
  setTimeout(function () { if (!held && goal === START && at === 2) sweep(performance.now()); }, 750);
  function sweep(start) {
    var LONG = 2100;
    requestAnimationFrame(function step(now) {
      if (held || goal !== START) return; // 사람이 먼저 돌리면 양보한다
      var u = clamp((now - start) / LONG, 0, 1), eased = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      at = 2 + (START - 2) * eased;
      draw();
      if (u < 1) requestAnimationFrame(step);
    });
  }
})();
