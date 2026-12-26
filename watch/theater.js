/* 상영 창: 링크를 누르면 이 페이지에서 바로 보여 준다. 주소는 #미션/종류/질문 형식이다(예: #b5-1/eval/3-1).
   새 탭으로 열기(⌘·Ctrl·가운데 버튼)와 스크립트가 없을 때는 원래 링크로 이동한다. */
(function () {
  'use strict';
  var box = document.querySelector('.theater');
  if (!box || !box.showModal) return;
  var LABEL = { guide: '가이드 영상', demo: '시연 재생기', eval: '평가 해설' };
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 47.99rem)');
  var screen = box.querySelector('.theater__screen'), list = box.querySelector('.theater__list');
  var tabs = box.querySelector('.theater__tabs'), rate = box.querySelector('.theater__rate');
  var pageLink = box.querySelector('[data-act="page"]'), copy = box.querySelector('[data-act="copy"]');
  var ids = Array.from(document.querySelectorAll('.card')).map(function (c) { return c.dataset.id; });
  var now = null, returnTo = null;

  function card(id) { return document.getElementById('m-' + id); }
  function link(id, kind) { var c = card(id); return c && c.querySelector('.kind[data-kind="' + kind + '"]'); }
  function parse(text) {
    var p = text.replace(/^#/, '').split('/');
    var a = p.length > 1 && /^[\w-]+$/.test(p[0]) && LABEL[p[1]] && link(p[0], p[1]);
    return a ? { id: p[0], kind: p[1], ask: p[2] || '' } : null;
  }
  function questions(id) { return Array.from(document.querySelectorAll('.qs[data-id="' + id + '"] .q')); }
  function questionId(q) { return q.dataset.open.split('/')[2]; }
  function make(tag, props) { return Object.assign(document.createElement(tag), props); }

  function writeHash(ask) {
    var hash = '#' + now.id + '/' + now.kind + (ask ? '/' + ask : '');
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }
  function mark(ask) {
    if (now.ask === ask) return;
    now.ask = ask;
    list.querySelectorAll('button').forEach(function (b) {
      if (b.dataset.ask !== ask) { b.removeAttribute('aria-current'); return; }
      b.setAttribute('aria-current', 'true');
      if (list.scrollHeight > list.clientHeight) list.scrollTo({ top: b.offsetTop - list.clientHeight / 3, behavior: calm.matches ? 'auto' : 'smooth' });
    });
    writeHash(ask);
  }
  function fillList(asks, jump) {
    list.replaceChildren.apply(list, asks.map(function (q) {
      var b = make('button', { type: 'button' });
      b.dataset.ask = questionId(q);
      b.append(make('b', { textContent: questionId(q) }), make('span', { textContent: q.querySelector('.q__name').textContent }));
      b.title = q.querySelector('.q__txt').textContent;
      b.addEventListener('click', function () { jump(q); });
      return b;
    }));
  }
  /* 재생기, 그리고 mp4 없이 페이지가 직접 재생하는 영상(B1-1). 평가 해설 페이지는 #질문 번호로 그 질문을 연다 */
  function showPage(url, show) {
    var asks = show.kind === 'eval' ? questions(show.id) : [];
    var first = asks.find(function (q) { return questionId(q) === show.ask; });
    var frame = make('iframe', { src: first ? first.href : url, title: show.id.toUpperCase() + ' ' + LABEL[show.kind], allow: 'fullscreen; autoplay' });
    fillList(asks, function (q) { frame.src = q.href; mark(questionId(q)); });
    screen.replaceChildren(frame);
  }
  function showVideo(film, show, play) {
    var video = make('video', { controls: true, playsInline: true, preload: 'metadata', poster: 'img/' + show.id + '-' + show.kind + '.webp' });
    var asks = show.kind === 'eval' ? questions(show.id) : [];
    var first = asks.find(function (q) { return questionId(q) === show.ask; });
    video.src = film + (first ? '#t=' + first.dataset.t : '');
    video.playbackRate = video.defaultPlaybackRate = Number(rate.querySelector('select').value);
    video.addEventListener('error', function () {
      var p = make('p', { className: 'theater__fail', textContent: '영상을 불러오지 못했습니다. ‘새 창에서 열기’로 다시 시도해 주세요.' });
      p.style.cssText = 'display:grid;place-items:center;margin:0;padding:2rem;text-align:center';
      screen.replaceChildren(p);
    });
    fillList(asks, function (q) { video.currentTime = Number(q.dataset.t); video.play().catch(function () {}); });
    if (asks.length) video.addEventListener('timeupdate', function () {
      if (!video.isConnected) return;
      var current = asks.filter(function (q) { return Number(q.dataset.t) <= video.currentTime + 0.3; }).pop();
      mark(current ? questionId(current) : '');
    });
    screen.replaceChildren(video);
    if (play) video.play().catch(function () {}); // 브라우저가 막으면 재생 버튼이 남는다
  }
  function render(show, play) {
    var a = link(show.id, show.kind), c = card(show.id);
    now = { id: show.id, kind: show.kind, ask: null };
    box.querySelector('#t-title b').textContent = show.id.toUpperCase();
    box.querySelector('#t-title span').textContent = c.querySelector('h3').textContent;
    var note = c.querySelector('.card__note');
    box.querySelector('.theater__intro').textContent = c.querySelector('.card__intro').textContent + (note ? ' ' + note.textContent : '');
    tabs.replaceChildren.apply(tabs, Object.keys(LABEL).map(function (kind) {
      var k = link(show.id, kind), off = !k || k.hasAttribute('data-pending');
      var b = make('button', { type: 'button', disabled: off, textContent: LABEL[kind] + (!k ? ' 없음' : off ? ' 준비 중' : '') });
      if (k) b.style.setProperty('--h', k.style.getPropertyValue('--h'));
      b.setAttribute('aria-pressed', String(kind === show.kind));
      b.addEventListener('click', function () { if (kind !== now.kind) go({ id: now.id, kind: kind, ask: '' }); });
      return b;
    }));
    pageLink.href = a.href;
    var film = a.dataset.film;
    screen.classList.toggle('is-app', !film);
    rate.hidden = !film;
    list.replaceChildren();
    if (film) showVideo(film, show, play);
    else showPage(a.href, show);
    box.querySelector('.theater__body').classList.toggle('has-list', show.kind === 'eval');
    box.querySelector('[data-act="prev"]').disabled = !neighbor(-1);
    box.querySelector('[data-act="next"]').disabled = !neighbor(1);
    box.scrollTop = 0;
    mark(show.ask);
    writeHash(show.ask);
  }
  function go(show) {
    var a = link(show.id, show.kind);
    if (a.hasAttribute('data-pending')) return;
    render(show, true);
  }
  function open(show, from, play) {
    var a = link(show.id, show.kind);
    if (!a || a.hasAttribute('data-pending')) return;
    returnTo = document.activeElement;
    // graze-face-tour 의 "면이 다가와 화면이 된다"를 브라우저의 화면 전환으로 옮겼다
    if (!from || calm.matches || !document.startViewTransition) { box.showModal(); render(show, play); return; }
    from.style.viewTransitionName = 'screen';
    var t = document.startViewTransition(function () {
      from.style.viewTransitionName = '';
      screen.style.viewTransitionName = 'screen';
      box.showModal(); render(show, play);
    });
    t.finished.finally(function () { screen.style.viewTransitionName = ''; });
  }
  function neighbor(by) { // 같은 종류의 자료가 공개된 가장 가까운 미션
    for (var i = ids.indexOf(now.id) + by; i >= 0 && i < ids.length; i += by) {
      var a = link(ids[i], now.kind);
      if (a && !a.hasAttribute('data-pending')) return ids[i];
    }
    return '';
  }
  function step(by) {
    var id = neighbor(by);
    if (id) go({ id: id, kind: now.kind, ask: '' });
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest('[data-open]');
    if (!a) return;
    var show = parse(a.dataset.open), target = show && link(show.id, show.kind);
    if (!target || target.hasAttribute('data-pending')) return;
    if (!target.dataset.film && narrow.matches) return; // 좁은 화면에서는 재생기를 온전한 페이지로 연다
    e.preventDefault();
    var shot = a.classList.contains('scr') ? a : a.closest('.card') && a.closest('.card').querySelector('.card__scr');
    open(show, shot, true);
  });
  box.querySelector('.theater__x').addEventListener('click', function () { box.close(); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  box.addEventListener('close', function () {
    screen.replaceChildren(); // 소리와 내려받기를 멈춘다
    list.replaceChildren();
    now = null;
    history.replaceState(null, '', location.pathname + location.search);
    if (returnTo && returnTo.isConnected) returnTo.focus({ preventScroll: true });
  });
  box.querySelector('[data-act="prev"]').addEventListener('click', function () { step(-1); });
  box.querySelector('[data-act="next"]').addEventListener('click', function () { step(1); });
  rate.querySelector('select').addEventListener('change', function (e) {
    var video = screen.querySelector('video');
    if (video) video.playbackRate = Number(e.target.value);
  });
  copy.addEventListener('click', function () {
    function say(text) { copy.textContent = text; setTimeout(function () { copy.textContent = '주소 복사'; }, 1600); }
    if (!navigator.clipboard) { say('주소창에서 복사하세요'); return; }
    navigator.clipboard.writeText(location.href).then(function () { say('복사했습니다'); }, function () { say('주소창에서 복사하세요'); });
  });

  /* 아직 공개 전인 평가 해설은 주소가 열렸는지 확인하고, 열렸으면 링크로 바꾼다 */
  function probe() {
    return Promise.all(Array.from(document.querySelectorAll('.card .kind[data-pending]')).map(function (a) {
      return fetch(a.dataset.film, { method: 'HEAD' }).then(function (r) {
        if (!r.ok) return;
        var id = a.closest('.card').dataset.id;
        document.querySelectorAll('[data-pending][data-open^="' + id + '/eval"]').forEach(function (el) {
          el.href = el.dataset.href;
          el.removeAttribute('data-pending');
          var meta = el.querySelector('.kind__m');
          if (meta) meta.textContent = meta.dataset.meta;
        });
      }, function () {}); // 확인하지 못하면 "준비 중"으로 둔다
    }));
  }
  function fromHash() {
    var show = parse(location.hash);
    if (!show || now) return;
    open(show, null, false);
  }
  addEventListener('hashchange', fromHash);
  var first = parse(location.hash);
  if (first && !link(first.id, first.kind).hasAttribute('data-pending')) { fromHash(); probe(); }
  else probe().then(fromHash);
})();
