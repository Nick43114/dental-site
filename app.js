(function () {
  'use strict';
  var C = window.CLINIC;

  /* ---------- helpers ---------- */
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var fmtT = function (m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
  var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var parseYmd = function (s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  var DAYS = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  var DAYS_FULL = ['неділя', 'понеділок', 'вівторок', 'середа', 'четвер', 'пʼятниця', 'субота'];
  var MONTHS = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
  var money = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₴'; };
  var longDate = function (s) { var d = parseYmd(s); return DAYS_FULL[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
  var svc = function (id) { return C.services.filter(function (s) { return s.id === id; })[0]; };
  var icon = function (n) { return '<svg aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  var hasHours = function (d) { return !!C.hours[d.getDay()]; };

  var store = {
    get: function () { try { return JSON.parse(localStorage.getItem(C.storageKey) || '[]'); } catch (e) { return []; } },
    set: function (v) { try { localStorage.setItem(C.storageKey, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- вільні години ---------- */
  function chairFree(list, ch, s, e) {
    return !list.some(function (b) { return b.chair === ch && s < b.end && e > b.start; });
  }
  function freeSlots(dateStr, dur) {
    var h = C.hours[parseYmd(dateStr).getDay()];
    if (!h) return [];
    var list = store.get().filter(function (b) { return b.date === dateStr; });
    var now = new Date();
    var isToday = ymd(now) === dateStr;
    var minStart = now.getHours() * 60 + now.getMinutes() + 60;
    var out = [];
    for (var s = h[0]; s + dur <= h[1]; s += C.slotStep) {
      if (isToday && s < minStart) continue;
      var e = s + dur + C.buffer;
      for (var ch = 1; ch <= C.chairs; ch++) {
        if (chairFree(list, ch, s, e)) { out.push(s); break; }
      }
    }
    return out;
  }
  function pickChair(dateStr, s, dur) {
    var list = store.get().filter(function (b) { return b.date === dateStr; });
    var e = s + dur + C.buffer;
    for (var ch = 1; ch <= C.chairs; ch++) if (chairFree(list, ch, s, e)) return ch;
    return 0;
  }

  /* ---------- ілюстрації ---------- */
  var TOOTH = 'M35 12C20 12 8 24 10 42C12 58 20 68 22 86C24 104 28 118 36 118C44 118 46 100 52 90C55 85 65 85 68 90C74 100 76 118 84 118C92 118 96 104 98 86C100 68 108 58 110 42C112 24 100 12 85 12C75 12 68 18 60 18C52 18 45 12 35 12Z';
  var STAR = 'M0-14C1.500-5 5-1.500 14 0 5 1.500 1.500 5 0 14-1.500 5-5 1.500-14 0-5-1.500-1.500-5 0-14Z';

  function photo(src, cls, extra) {
    var img = src ? '<img src="' + esc(src) + '" alt="" loading="lazy" onerror="this.remove()">' : '';
    var art = '';
    if (!extra) {
      art = cls === 'main'
        ? '<svg class="ph-art big" viewBox="0 0 120 130" aria-hidden="true"><path d="' + TOOTH + '" fill="#fff" stroke="#123D32" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="38" cy="66" rx="8" ry="5" fill="#D8613C" opacity=".35"/><ellipse cx="82" cy="66" rx="8" ry="5" fill="#D8613C" opacity=".35"/><circle cx="44" cy="54" r="3.2" fill="#13241E"/><circle cx="76" cy="54" r="3.2" fill="#13241E"/><path d="M48 64Q60 77 72 64" fill="none" stroke="#13241E" stroke-width="3" stroke-linecap="round"/></svg>'
        : '<svg class="ph-art" viewBox="0 0 120 130" aria-hidden="true"><path d="' + TOOTH + '" fill="currentColor"/></svg>';
    }
    return '<div class="ph ' + cls + '">' + (extra || '') + art + img + '</div>';
  }

  function avatar(d) {
    var hair = '';
    if (d.style === 'long') hair = '<path d="M38 58C36 30 52 24 62 24C78 24 86 38 82 58C84 70 86 80 84 92C80 82 78 70 78 58C74 46 62 42 52 40C46 42 42 48 42 58C42 70 40 82 36 92C34 80 38 70 38 58Z" fill="' + d.hair + '"/>';
    else if (d.style === 'bun') hair = '<circle cx="60" cy="21" r="10" fill="' + d.hair + '"/><path d="M39 56C37 32 50 26 61 26C76 26 84 36 81 56C78 44 70 40 60 40C50 40 42 44 39 56Z" fill="' + d.hair + '"/>';
    else hair = '<path d="M39 54C38 32 50 26 62 26C76 26 84 36 81 54C78 44 70 40 60 40C50 40 42 44 39 54Z" fill="' + d.hair + '"/>';
    return '<svg class="av" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + esc(d.name) + '"><rect width="120" height="120" fill="' + d.bg + '"/>' +
      '<path d="M8 124C10 94 32 86 60 86C88 86 110 94 112 124Z" fill="#fff"/><path d="M47 86L60 106L73 86" fill="none" stroke="#123D32" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="52" y="72" width="16" height="16" rx="6" fill="' + d.skin + '"/><ellipse cx="60" cy="58" rx="20" ry="23" fill="' + d.skin + '"/>' + hair +
      '<circle cx="52" cy="59" r="1.900" fill="#16302F"/><circle cx="68" cy="59" r="1.900" fill="#16302F"/>' +
      '<path d="M53 68Q60 74 67 68" fill="none" stroke="#16302F" stroke-width="2" stroke-linecap="round"/></svg>';
  }

  function mapArt() {
    return '<svg viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="320" fill="var(--mint)"/>' +
      '<g fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".9"><path d="M-10 80L410 120"/><path d="M60-10L120 330"/><path d="M-10 250L420 210"/><path d="M290-10L250 330"/></g>' +
      '<g fill="none" stroke="#fff" stroke-width="6" opacity=".7"><path d="M-10 170L410 180"/><path d="M180-10L190 330"/><path d="M330 100L410 40"/></g>' +
      '<rect x="205" y="130" width="60" height="38" rx="8" fill="#B9DED3"/><rect x="70" y="190" width="70" height="44" rx="8" fill="#B9DED3"/><rect x="285" y="215" width="70" height="50" rx="8" fill="#B9DED3"/><rect x="85" y="20" width="60" height="40" rx="8" fill="#B9DED3"/>' +
      '<g transform="translate(190 120)"><ellipse cx="0" cy="50" rx="18" ry="6" fill="#123D32" opacity=".25"/><path d="M0 50C0 50 -26 22 -26 0A26 26 0 0 1 26 0C26 22 0 50 0 50Z" fill="#D8613C"/><circle cx="0" cy="0" r="11" fill="#fff"/></g></svg>';
  }

  /* ---------- сторінки ---------- */
  function home() {
    var P = C.photos || {};
    var star = '<svg viewBox="0 0 24 24" width="14" height="14"><use href="#i-arrow"/></svg>';
    var mq = C.marquee.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
    return '<div class="view-in">' +
      '<section class="hero"><div class="wrap"><div class="hero-card">' +
      '<div class="hero-l"><span class="tagline"><i></i>' + esc(C.name) + ' · стоматологія</span>' +
      '<h1>Спокійний шлях до <em>впевненої</em> усмішки</h1>' +
      '<p class="lead">Камерна клініка, де лікують дбайливо, без поспіху і без жаргону. Обирайте послугу та приходьте в точно вибрану годину.</p>' +
      '<div class="hero-cta"><a class="btn" href="#/book">Записатися онлайн ' + icon('arrow') + '</a><a class="ulink" href="#/services">Наші послуги ' + icon('arrow') + '</a></div>' +
      '<div class="hero-stats"><div class="hs"><b data-count="12" data-suf="+">0</b><span>років досвіду</span></div><div class="hs"><b data-count="9000" data-suf="+">0</b><span>пацієнтів</span></div><div class="hs"><b>4.9</b><span>середня оцінка</span></div></div></div>' +
      '<div class="hero-r"><span class="chip-tag">Без болю · Без черг</span>' + photo(P.hero, 'main') + photo(P.hero2, 'sub') +
      '<div class="glass float-card"><small>Найближчий вільний час</small><b>' + nextFree() + '</b><a href="#/book">Записатися ' + icon('arrow') + '</a></div></div>' +
      '</div></div></section>' +

      '<div class="marquee" aria-hidden="true"><div class="mq">' + mq + mq + mq + mq + '</div></div>' +

      '<section><div class="wrap"><div class="sec-head rv"><span class="eyebrow">Чому ми</span><h2>Стоматологія, у яку <em>не страшно</em> повертатися</h2></div>' +
      '<div class="bento">' +
      '<div class="bn a rv"><h3>Лікування без болю</h3><p>Сучасна анестезія, повільний темп і пояснення кожного кроку. Страшно — скажіть, зробимо паузу.</p><div class="k">0 болю</div></div>' +
      '<div class="bn b rv"><h3>Без очікування</h3><p>Ви обираєте точну годину онлайн. Між візитами закладаємо запас, щоб ніхто не чекав у коридорі.</p><div class="k">+15 хв</div></div>' +
      '<div class="bn c rv"><h3>Чесний план і ціна</h3><p>Спочатку огляд і кошторис, потім лікування. Ніяких сюрпризів у рахунку.</p><div class="k">100%</div></div>' +
      '</div></div></section>' +

      '<section style="padding-top:0"><div class="wrap"><div class="sec-head rv"><span class="eyebrow">Послуги</span><h2>Усе для здорових зубів <em>в одному місці</em></h2></div>' +
      '<div class="rows rv">' + C.services.slice(0, 6).map(svcRow).join('') + '</div>' +
      '<div class="rv" style="margin-top:32px"><a class="btn btn-ghost" href="#/services">Усі послуги та ціни ' + icon('arrow') + '</a></div></div></section>' +

      '<section class="dark"><div class="wrap"><div class="sec-head rv"><span class="eyebrow">Як це відбувається</span><h2>Чотири кроки до <em>усмішки</em>, якою пишаєтесь</h2></div>' +
      '<div class="steps4">' +
      '<div class="st rv"><i>01</i><h3>Запис за хвилину</h3><p>Обираєте послугу та вільну годину. Чекати дзвінка не потрібно.</p></div>' +
      '<div class="st rv"><i>02</i><h3>Огляд і план</h3><p>Лікар оцінює стан зубів і чесно називає варіанти та вартість.</p></div>' +
      '<div class="st rv"><i>03</i><h3>Дбайливе лікування</h3><p>Анестезія, акуратна робота, пледи й навушники для спокою.</p></div>' +
      '<div class="st rv"><i>04</i><h3>Усмішка надовго</h3><p>Нагадуємо про огляди й даємо гарантію на виконані роботи.</p></div>' +
      '</div></div></section>' +

      '<section><div class="wrap"><div class="sec-head rv"><span class="eyebrow">Команда</span><h2>Лікарі, які <em>пояснюють</em>, а не лякають</h2></div>' +
      '<div class="docs">' + C.doctors.map(function (d, i) {
        return '<div class="doc rv">' + photo((P.doctors || [])[i], '', avatar(d)) + '<h3>' + esc(d.name) + '</h3><div class="role">' + esc(d.role) + '</div><small>' + esc(d.exp) + '</small></div>';
      }).join('') + '</div></div></section>' +

      '<section style="padding-top:0"><div class="wrap"><div class="cta rv"><div><h2>Час подбати про <em>свою усмішку</em></h2><p>Запишіться на консультацію — підберемо зручну годину вже сьогодні.</p></div>' +
      '<a class="btn btn-lime" href="#/book">Обрати час ' + icon('arrow') + '</a></div></div></section></div>';
  }

  function nextFree() {
    var d = new Date(); d.setHours(0, 0, 0, 0);
    var dur = C.services[0].dur;
    for (var i = 0; i < C.bookDays; i++) {
      var x = new Date(d.getTime()); x.setDate(d.getDate() + i);
      if (!hasHours(x)) continue;
      var sl = freeSlots(ymd(x), dur);
      if (sl.length) return (i === 0 ? 'Сьогодні' : i === 1 ? 'Завтра' : DAYS_FULL[x.getDay()] + ', ' + x.getDate() + ' ' + MONTHS[x.getMonth()]) + ' о ' + fmtT(sl[0]);
    }
    return 'Дізнайтесь у адміністратора';
  }

  function svcRow(s, i) {
    return '<a class="row" href="#/book?s=' + s.id + '"><span class="num">' + pad(i + 1) + '</span><div><h3>' + esc(s.title) + '</h3><p>' + esc(s.desc) + '</p></div>' +
      '<div class="row-m"><b>від ' + money(s.price) + '</b><span>' + s.dur + ' хв</span></div><span class="go">' + icon('arrow') + '</span></a>';
  }

  function services() {
    return '<div class="view-in"><div class="wrap page-h"><span class="eyebrow">Послуги та ціни</span><h1>Усе для <em>здорових</em> зубів</h1>' +
      '<p class="lead">Ціни вказано «від» — точну вартість лікар називає після огляду. Тривалість використовується для запису на конкретну годину.</p></div>' +
      '<section style="padding-top:36px"><div class="wrap"><div class="rows">' + C.services.map(svcRow).join('') + '</div></div></section></div>';
  }

  function faq() {
    return '<div class="view-in"><div class="wrap page-h"><span class="eyebrow">Питання та відповіді</span><h1>Відповіді на те, що <em>часто</em> питають</h1>' +
      '<div class="search">' + icon('mirror') + '<input id="faqQ" type="search" placeholder="Наприклад: біль, діти, гарантія" aria-label="Пошук"></div>' +
      '<div class="chips" id="faqTags"></div><div class="faq-list" id="faqList"></div>' +
      '<div class="rv" style="margin-top:32px"><p class="lead" style="margin-bottom:16px">Не знайшли відповідь? Зателефонуйте або запишіться на консультацію.</p><a class="btn" href="#/contacts">Контакти ' + icon('arrow') + '</a></div></div></div>';
  }
  var F = { q: '', tag: '' };
  function renderFaq() {
    var tags = [''].concat(C.faq.map(function (f) { return f.tag; }).filter(function (t, i, a) { return a.indexOf(t) === i; }));
    $('#faqTags').innerHTML = tags.map(function (t) {
      return '<button class="chip' + (F.tag === t ? ' on' : '') + '" data-act="tag" data-v="' + esc(t) + '">' + (t || 'Усі') + '</button>';
    }).join('');
    var q = F.q.trim().toLowerCase();
    var items = C.faq.filter(function (f) {
      return (!F.tag || f.tag === F.tag) && (!q || (f.q + ' ' + f.a + ' ' + f.tag).toLowerCase().indexOf(q) > -1);
    });
    $('#faqList').innerHTML = items.length ? items.map(function (f) {
      return '<details><summary><span><span class="tag">' + esc(f.tag) + '</span>' + esc(f.q) + '</span></summary><div class="ans">' + esc(f.a) + '</div></details>';
    }).join('') : '<div class="empty">Нічого не знайшли. Спробуйте інше слово або зателефонуйте нам.</div>';
  }

  function contacts() {
    var today = new Date().getDay();
    var order = [1, 2, 3, 4, 5, 6, 0];
    var rows = order.map(function (d) {
      var h = C.hours[d];
      return '<tr class="' + (d === today ? 'today ' : '') + (h ? '' : 'off') + '"><td>' + DAYS_FULL[d].charAt(0).toUpperCase() + DAYS_FULL[d].slice(1) + '</td><td>' + (h ? fmtT(h[0]) + ' – ' + fmtT(h[1]) : 'вихідний') + '</td></tr>';
    }).join('');
    var mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(C.address);
    return '<div class="view-in"><div class="wrap page-h"><span class="eyebrow">Контакти</span><h1>Чекаємо <em>на вас</em></h1></div>' +
      '<section style="padding-top:32px"><div class="wrap c-grid"><div class="card c-list">' +
      '<div class="c-item"><div class="ic">' + icon('pin') + '</div><div><b>Адреса</b><a href="' + mapUrl + '" target="_blank" rel="noopener">' + esc(C.address) + '</a></div></div>' +
      '<div class="c-item"><div class="ic">' + icon('phone') + '</div><div><b>Телефон</b><a href="tel:' + esc(C.phoneRaw) + '">' + esc(C.phone) + '</a></div></div>' +
      '<div class="c-item"><div class="ic">' + icon('mail') + '</div><div><b>Пошта</b><a href="mailto:' + esc(C.email) + '">' + esc(C.email) + '</a></div></div>' +
      '<div><b>Години роботи</b><table class="hours">' + rows + '</table></div></div>' +
      '<div class="map">' + mapArt() + '</div></div>' +
      '<div class="wrap" style="margin-top:28px"><a class="btn" href="#/book">Записатися ' + icon('arrow') + '</a></div></section></div>';
  }

  /* ---------- запис ---------- */
  var S = { svc: '', date: '', time: null, name: '', phone: '', note: '', err: '', done: null };

  function book(q) {
    var id = q.get('s');
    if (id && svc(id)) { S.svc = id; S.time = null; }
    S.done = null; S.err = '';
    return '<div class="view-in"><div class="wrap page-h"><span class="eyebrow">Онлайн-запис</span><h1>Оберіть <em>зручну</em> годину</h1>' +
      '<p class="lead">Показуємо лише вільний час з урахуванням тривалості процедури.</p></div>' +
      '<section style="padding-top:32px"><div class="wrap"><div class="bk" id="bk"></div></div></section></div>';
  }

  function renderBook() {
    var el = $('#bk'); if (!el) return;
    if (S.done) { el.innerHTML = doneHtml(S.done); return; }
    var s = svc(S.svc);
    var h = '<div class="panel"><h3><i>1</i>Послуга</h3><div class="chips">' + C.services.map(function (x) {
      return '<button class="chip' + (x.id === S.svc ? ' on' : '') + '" data-act="svc" data-v="' + x.id + '">' + esc(x.title) + '<small>' + x.dur + ' хв</small></button>';
    }).join('') + '</div></div>';

    if (s) {
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var days = '';
      for (var i = 0; i < C.bookDays; i++) {
        var d = new Date(today.getTime()); d.setDate(today.getDate() + i);
        var k = ymd(d), open = hasHours(d);
        days += '<button class="dt' + (k === S.date ? ' on' : '') + '" data-act="date" data-v="' + k + '"' + (open ? '' : ' disabled') + '><span>' + DAYS[d.getDay()] + '</span><b>' + d.getDate() + '</b><span>' + MONTHS[d.getMonth()].slice(0, 3) + '</span></button>';
      }
      h += '<div class="panel"><h3><i>2</i>День</h3><div class="dates">' + days + '</div></div>';
    }
    if (s && S.date) {
      var slots = freeSlots(S.date, s.dur);
      h += '<div class="panel" id="timesP"><h3><i>3</i>Година</h3>' + (slots.length ? '<div class="times">' + slots.map(function (t) {
        return '<button class="tm' + (t === S.time ? ' on' : '') + '" data-act="time" data-v="' + t + '">' + fmtT(t) + '</button>';
      }).join('') + '</div>' : '<div class="empty">На цей день вільного часу немає. Оберіть, будь ласка, інший день.</div>') + '</div>';
    }
    if (s && S.date && S.time != null) {
      h += '<div class="panel" id="formP"><h3><i>4</i>Ваші дані</h3>' +
        '<div class="sum"><span>' + icon(s.icon) + esc(s.title) + '</span><span>' + icon('clock') + longDate(S.date) + ', ' + fmtT(S.time) + '–' + fmtT(S.time + s.dur) + '</span></div>' +
        '<div class="field"><label for="fn">Імʼя</label><input id="fn" data-f="name" autocomplete="name" value="' + esc(S.name) + '" placeholder="Як до вас звертатися"></div>' +
        '<div class="field"><label for="fp">Телефон</label><input id="fp" data-f="phone" type="tel" inputmode="tel" autocomplete="tel" value="' + esc(S.phone) + '" placeholder="+380 __ ___ __ __"></div>' +
        '<div class="field"><label for="fc">Коментар <span style="font-weight:500;color:var(--muted)">(необовʼязково)</span></label><textarea id="fc" data-f="note" placeholder="Наприклад: болить зуб справа знизу">' + esc(S.note) + '</textarea></div>' +
        (S.err ? '<p class="err">' + esc(S.err) + '</p>' : '') +
        '<button class="btn" data-act="submit">Підтвердити запис ' + icon('arrow') + '</button></div>';
    }
    el.innerHTML = h;
  }

  function doneHtml(b) {
    var s = svc(b.svc);
    return '<div class="panel done"><svg class="ok" viewBox="0 0 84 84"><circle cx="42" cy="42" r="42"/><path d="M26 43l11 11 21-24"/></svg>' +
      '<h2>Ви записані!</h2><p class="lead" style="margin:10px auto 0">Чекаємо вас у ' + esc(C.name) + '. Нагадайте собі про візит — додайте його в календар.</p>' +
      '<dl><dt>Послуга</dt><dd>' + esc(s ? s.title : '') + '</dd><dt>Коли</dt><dd>' + longDate(b.date) + '</dd><dt>Година</dt><dd>' + fmtT(b.start) + '–' + fmtT(b.start + b.dur) + '</dd><dt>Адреса</dt><dd>' + esc(C.address) + '</dd></dl>' +
      '<div class="row2"><button class="btn" data-act="ics">Додати в календар</button><button class="btn btn-ghost" data-act="newbk">Новий запис</button></div></div>';
  }

  function submitBook() {
    var s = svc(S.svc);
    var digits = S.phone.replace(/\D/g, '');
    if (S.name.trim().length < 2) { S.err = 'Вкажіть, будь ласка, імʼя.'; return renderBook(); }
    if (digits.length < 10) { S.err = 'Перевірте номер телефону — у ньому має бути щонайменше 10 цифр.'; return renderBook(); }
    var ch = pickChair(S.date, S.time, s.dur);
    if (!ch) { S.err = 'Цю годину щойно зайняли. Оберіть, будь ласка, іншу.'; S.time = null; return renderBook(); }
    var b = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: S.date, start: S.time, end: S.time + s.dur + C.buffer, dur: s.dur, svc: s.id, chair: ch, name: S.name.trim(), phone: S.phone.trim(), note: S.note.trim(), created: Date.now() };
    var list = store.get(); list.push(b); store.set(list);
    S.done = b; S.err = '';
    renderBook(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function downloadIcs(b) {
    var s = svc(b.svc), d = b.date.replace(/-/g, '');
    var t = function (m) { return d + 'T' + pad(Math.floor(m / 60)) + pad(m % 60) + '00'; };
    var txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + C.name + '//UK', 'BEGIN:VEVENT', 'UID:' + b.id + '@dental', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
      'DTSTART:' + t(b.start), 'DTEND:' + t(b.start + b.dur), 'SUMMARY:' + C.name + ' — ' + s.title, 'LOCATION:' + C.address, 'DESCRIPTION:Тел. ' + C.phone,
      'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Візит до стоматолога', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' }));
    a.download = 'vizyt.ics'; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- кабінет власника ---------- */
  var ownerErr = '';
  function owner() {
    if (sessionStorage.getItem('own') !== '1') {
      return '<div class="view-in"><div class="wrap page-h"><span class="eyebrow">Для власника</span><h1>Кабі<em>нет</em></h1></div><section style="padding-top:28px"><div class="wrap"><div class="panel" style="max-width:420px">' +
        '<div class="field"><label for="pw">Пароль</label><input id="pw" type="password" autocomplete="current-password"></div>' + (ownerErr ? '<p class="err">' + esc(ownerErr) + '</p>' : '') +
        '<button class="btn btn-teal" data-act="login">Увійти</button></div></div></section></div>';
    }
    var now = ymd(new Date());
    var all = store.get().sort(function (a, b) { return a.date === b.date ? a.start - b.start : (a.date < b.date ? -1 : 1); });
    var up = all.filter(function (b) { return b.date >= now; });
    var todayN = all.filter(function (b) { return b.date === now; }).length;
    var revenue = up.reduce(function (n, b) { var s = svc(b.svc); return n + (s ? s.price : 0); }, 0);
    var byDay = {};
    up.forEach(function (b) { (byDay[b.date] = byDay[b.date] || []).push(b); });
    // навантаження на 7 днів
    var week = [], mx = 1, t0 = new Date(); t0.setHours(0, 0, 0, 0);
    for (var i = 0; i < 7; i++) {
      var x = new Date(t0.getTime()); x.setDate(t0.getDate() + i);
      var n = (byDay[ymd(x)] || []).length; mx = Math.max(mx, n); week.push({ d: DAYS[x.getDay()], n: n, today: i === 0 });
    }
    var bars = week.map(function (w) {
      return '<div class="bar' + (w.today ? ' hot' : '') + '"><b>' + (w.n || '') + '</b><i style="height:' + Math.max(8, Math.round(w.n / mx * 100)) + '%"></i>' + w.d + '</div>';
    }).join('');
    var body = Object.keys(byDay).map(function (d) {
      return '<h3 class="day-h">' + longDate(d) + '</h3>' + byDay[d].map(function (b) {
        var s = svc(b.svc);
        return '<div class="bk-row"><div class="t">' + fmtT(b.start) + '</div><div><b>' + esc(b.name) + '</b> · <a href="tel:' + esc(b.phone.replace(/[^\d+]/g, '')) + '">' + esc(b.phone) + '</a><small>' + esc(s ? s.title : b.svc) + ' · ' + b.dur + ' хв · крісло ' + b.chair + (b.note ? ' · ' + esc(b.note) : '') + '</small></div><button class="x" data-act="del" data-v="' + b.id + '" aria-label="Видалити запис">×</button></div>';
      }).join('');
    }).join('') || '<div class="empty" style="margin-top:20px">Майбутніх записів поки немає.</div>';
    return '<div class="view-in"><section style="padding-top:clamp(20px,4vw,40px)"><div class="wrap"><div class="dash">' +
      '<div class="dash-h"><div><small>Кабінет власника</small><h1>Записи <em>пацієнтів</em></h1></div><div class="dash-btns"><button class="chip" data-act="csv">Експорт у CSV</button><button class="chip" data-act="past">Очистити минулі</button><button class="chip" data-act="logout">Вийти</button></div></div>' +
      '<div class="dash-grid"><div class="gl"><h3>Навантаження на 7 днів</h3><div class="bars">' + bars + '</div></div>' +
      '<div class="gl"><h3>Майбутні записи</h3><div class="big-n">' + up.length + '<small> візитів</small></div><div class="mini"><div><b>' + todayN + '</b><span>сьогодні</span></div><div><b>' + money(revenue) + '</b><span>орієнтовно за послугами</span></div></div></div></div>' +
      body + '<div class="note"><b>Важливо.</b> Записи зберігаються в браузері цього пристрою, а пароль перевіряється на самій сторінці. Для реальної клініки потрібен сервер із базою даних — тоді записи бачитимуть усі пристрої, а пароль буде захищено.</div></div></div></section></div>';
  }

  /* ---------- маршрутизатор ---------- */
  var view = $('#view');
  var routes = { '': home, services: services, book: book, faq: faq, contacts: contacts, owner: owner };
  var after = {
    book: function () { renderBook(); },
    faq: function () { F = { q: '', tag: '' }; renderFaq(); }
  };

  function route() {
    var raw = location.hash.replace(/^#\/?/, '').split('?');
    var path = raw[0].replace(/\/$/, ''), q = new URLSearchParams(raw[1] || '');
    if (!routes.hasOwnProperty(path)) path = '';
    view.innerHTML = routes[path](q);
    if (after[path]) after[path](q);
    $$('.nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-r') === path); });
    $('#nav').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false');
    window.scrollTo(0, 0);
    initReveal();
  }

  /* ---------- анімації ---------- */
  var io = null;
  function countUp(el) {
    var to = +el.getAttribute('data-count'), suf = el.getAttribute('data-suf') || '', t0 = performance.now(), dur = 1400;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { el.textContent = to.toLocaleString('uk-UA') + suf; return; }
    (function tick(t) {
      var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e).toLocaleString('uk-UA') + suf;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  function initReveal() {
    var els = $$('.rv', view);
    $$('[data-count]', view).forEach(function (c) { if (!c.closest('.rv')) countUp(c); });
    els.forEach(function (el) {
      var i = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains('rv'); }).indexOf(el);
      el.style.setProperty('--d', Math.min(i, 6) * 0.08 + 's');
    });
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); $$('[data-count]', view).forEach(countUp); return; }
    if (io) io.disconnect();
    io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        x.target.classList.add('in');
        $$('[data-count]', x.target).forEach(countUp);
        io.unobserve(x.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- події ---------- */
  var act = {
    svc: function (t) { S.svc = t.getAttribute('data-v'); S.time = null; renderBook(); },
    date: function (t) { S.date = t.getAttribute('data-v'); S.time = null; renderBook(); var p = $('#timesP'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
    time: function (t) { S.time = +t.getAttribute('data-v'); S.err = ''; renderBook(); var p = $('#formP'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    submit: submitBook,
    ics: function () { if (S.done) downloadIcs(S.done); },
    newbk: function () { S = { svc: '', date: '', time: null, name: S.name, phone: S.phone, note: '', err: '', done: null }; renderBook(); },
    tag: function (t) { F.tag = t.getAttribute('data-v'); renderFaq(); },
    login: function () {
      if ($('#pw').value === C.ownerPassword) { sessionStorage.setItem('own', '1'); ownerErr = ''; } else { ownerErr = 'Невірний пароль.'; }
      route();
    },
    logout: function () { sessionStorage.removeItem('own'); route(); },
    del: function (t) {
      if (!confirm('Видалити цей запис? Час знову стане вільним.')) return;
      var id = t.getAttribute('data-v'); store.set(store.get().filter(function (b) { return b.id !== id; })); route();
    },
    past: function () {
      var n = ymd(new Date());
      if (!confirm('Видалити всі записи за минулі дні?')) return;
      store.set(store.get().filter(function (b) { return b.date >= n; })); route();
    },
    csv: function () {
      var rows = [['Дата', 'Початок', 'Кінець', 'Послуга', 'Імʼя', 'Телефон', 'Крісло', 'Коментар']].concat(store.get().sort(function (a, b) { return a.date === b.date ? a.start - b.start : (a.date < b.date ? -1 : 1); }).map(function (b) {
        var s = svc(b.svc); return [b.date, fmtT(b.start), fmtT(b.start + b.dur), s ? s.title : b.svc, b.name, b.phone, b.chair, b.note];
      }));
      var csv = '\ufeff' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'zapysy.csv';
      document.body.appendChild(a); a.click(); a.remove();
    }
  };
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    if (act[t.getAttribute('data-act')]) act[t.getAttribute('data-act')](t, e);
  });
  document.addEventListener('input', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-f');
    if (f) S[f] = e.target.value;
    if (e.target.id === 'faqQ') { F.q = e.target.value; renderFaq(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.id === 'pw') act.login();
  });
  $('#burger').addEventListener('click', function () {
    var o = $('#nav').classList.toggle('open'); this.setAttribute('aria-expanded', o ? 'true' : 'false');
  });
  window.addEventListener('scroll', function () { $('#top').classList.toggle('stuck', window.scrollY > 8); }, { passive: true });
  window.addEventListener('hashchange', route);

  /* ---------- «додайте на головний екран» (лише телефон) ---------- */
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e; var b = $('#a2hsInstall'); if (b) b.hidden = false;
  });
  function initA2HS() {
    var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    var ua = navigator.userAgent || '';
    var phone = /Android.+Mobile|iPhone|iPod/i.test(ua) || (/iPad/i.test(ua) && innerWidth < 820);
    var closed = false; try { closed = sessionStorage.getItem('a2hsOff') === '1'; } catch (e) {}
    if (standalone || !phone || closed) return;
    var ios = /iPhone|iPad|iPod/i.test(ua);
    $('#a2hsHow').textContent = ios ? 'Натисніть «Поділитися» → «На початковий екран».' : 'Меню браузера ⋮ → «Додати на головний екран».';
    $('#a2hs').hidden = false; document.body.classList.add('has-a2hs');
    $('#a2hsClose').addEventListener('click', function () { $('#a2hs').hidden = true; document.body.classList.remove('has-a2hs'); try { sessionStorage.setItem('a2hsOff', '1'); } catch (e) {} });
    $('#a2hsInstall').addEventListener('click', function () {
      if (!deferred) return; deferred.prompt(); deferred.userChoice.then(function () { $('#a2hs').hidden = true; document.body.classList.remove('has-a2hs'); });
    });
    if (deferred) $('#a2hsInstall').hidden = false;
  }

  /* ---------- старт ---------- */
  document.title = C.name + ' — стоматологія';
  $('#logoName').textContent = C.name;
  $('#fName').textContent = C.name;
  $('#fTag').textContent = C.tagline;
  route();
  initA2HS();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {} });
  }
})();
