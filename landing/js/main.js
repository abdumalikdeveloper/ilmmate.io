/* ═══════════════════════════════════════
   ILMMATE — MAIN JS v3
   Clean cursor (no follower), scroll
   animations, magnetic buttons, spotlight,
   particles, counters, tilt, parallax
═══════════════════════════════════════ */
(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const isMobile = () => window.matchMedia('(hover:none)').matches;
  const noMotion = window.matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ── THEME ───────────────────────────── */
  const html = document.documentElement;
  const themeBtn = $('#themeToggle');
  html.setAttribute('data-theme', localStorage.getItem('ilmmate-theme') || 'dark');
  themeBtn?.addEventListener('click', () => {
    const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('ilmmate-theme', next);
  });

  /* ── NAVBAR ──────────────────────────── */
  const nav = $('#nav');
  const burger = $('#burger');
  const mobileMenu = $('#mobileMenu');
  window.addEventListener('scroll', () => {
    nav?.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });
  burger?.addEventListener('click', () => mobileMenu?.classList.toggle('open'));
  $$('.nav-mobile-menu a').forEach(a => {
    a.addEventListener('click', () => mobileMenu?.classList.remove('open'));
  });

  /* ── SCROLL PROGRESS BAR ─────────────── */
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;top:0;left:0;height:2px;z-index:9999;pointer-events:none;background:linear-gradient(90deg,#468432,#9AD872,#FFEF91,#FFA02E);transition:width .08s linear;width:0%';
  document.body.appendChild(bar);
  window.addEventListener('scroll', () => {
    const h = document.documentElement;
    bar.style.width = (window.scrollY / (h.scrollHeight - h.clientHeight) * 100) + '%';
  }, { passive: true });

  /* ── SCROLL REVEAL ───────────────────── */
  if (!noMotion) {
    const srEls = $$('.sr, .sr-h');
    const srObs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const siblings = $$('.sr, .sr-h', el.parentElement);
        const idx = siblings.indexOf(el);
        const base = +(el.dataset.srDelay || 0);
        setTimeout(() => el.classList.add('visible'), base + idx * 65);
        srObs.unobserve(el);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' });
    srEls.forEach(el => srObs.observe(el));
  } else {
    $$('.sr, .sr-h').forEach(el => el.classList.add('visible'));
  }

  /* ── MAGNETIC BUTTONS ────────────────── */
  if (!isMobile() && !noMotion) {
    $$('.mag-btn').forEach(btn => {
      let ticking = false;
      btn.addEventListener('mousemove', e => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const r = btn.getBoundingClientRect();
          const x = (e.clientX - r.left - r.width / 2) * 0.2;
          const y = (e.clientY - r.top - r.height / 2) * 0.25;
          btn.style.transform = `translate(${x}px,${y}px) scale(1.04)`;
          ticking = false;
        });
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1)';
        btn.style.transform = '';
        setTimeout(() => btn.style.transition = '', 500);
      });
      btn.addEventListener('mouseenter', () => btn.style.transition = 'none');
    });
  }

  /* ── SPOTLIGHT CARDS ─────────────────── */
  $$('.spotlight-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    });
  });

  /* ── 3D TILT — Feature Cards ─────────── */
  if (!isMobile() && !noMotion) {
    $$('.feat-card').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transition = 'none';
        card.style.transform = `perspective(700px) rotateX(${y * -9}deg) rotateY(${x * 11}deg) translateZ(6px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transition = 'transform .65s cubic-bezier(.16,1,.3,1)';
        card.style.transform = '';
      });
    });
  }

  /* ── PARALLAX ORBS ───────────────────── */
  if (!isMobile() && !noMotion) {
    const orbs = $$('.hero-orb');
    let ox = 0, oy = 0;
    window.addEventListener('mousemove', e => {
      ox = (e.clientX / window.innerWidth - 0.5) * 22;
      oy = (e.clientY / window.innerHeight - 0.5) * 22;
    }, { passive: true });
    let raf;
    function animateOrbs() {
      orbs.forEach((o, i) => {
        const f = (i + 1) * 0.42;
        o.style.transform = `translate(${ox * f}px,${oy * f}px)`;
      });
      raf = requestAnimationFrame(animateOrbs);
    }
    animateOrbs();
  }

  /* ── COUNTER ANIMATION ───────────────── */
  const fmt = n => n >= 1000000
    ? (n / 1000).toLocaleString('uz') + 'K'
    : n >= 1000 ? n.toLocaleString('uz') : String(n);

  const cObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = +el.dataset.target;
      const suf = el.dataset.suf || '';
      const dur = 1800;
      const t0 = Date.now();
      const tick = () => {
        const p = Math.min((Date.now() - t0) / dur, 1);
        const val = Math.floor((1 - Math.pow(1 - p, 3)) * target);
        el.textContent = fmt(val) + (p >= 1 ? suf : '');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      cObs.unobserve(el);
    });
  }, { threshold: 0.5 });
  $$('.stat-n[data-target]').forEach(el => cObs.observe(el));

  /* ── PROGRESS BAR FILLS ──────────────── */
  const bObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.style.width = (e.target.dataset.pct || 75) + '%';
      bObs.unobserve(e.target);
    });
  }, { threshold: 0.4 });
  $$('.sv-bar-fill[data-pct]').forEach(b => bObs.observe(b));

  /* ── FAQ ACCORDION ───────────────────── */
  window.toggleFaq = el => {
    const open = el.classList.contains('open');
    $$('.faq-item.open').forEach(i => i.classList.remove('open'));
    if (!open) el.classList.add('open');
  };

  /* ── SMOOTH SCROLL ───────────────────── */
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = $(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' });
    });
  });

  /* ── ACTIVE NAV ──────────────────────── */
  const sections = $$('section[id]');
  const navAs = $$('.nav-a');
  window.addEventListener('scroll', () => {
    const sy = window.scrollY + 140;
    sections.forEach(sec => {
      if (sy >= sec.offsetTop && sy < sec.offsetTop + sec.offsetHeight) {
        navAs.forEach(l => {
          l.style.color = l.getAttribute('href') === `#${sec.id}` ? 'var(--text)' : '';
        });
      }
    });
  }, { passive: true });

  /* ── LANG PILLS ──────────────────────── */
  $$('.lang-pills').forEach(group => {
    $$('.lp', group).forEach(pill => {
      pill.addEventListener('click', () => {
        $$('.lp', group).forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
      });
    });
  });

  /* ── PARTICLES ───────────────────────── */
  function initParticles(id, palette) {
    const canvas = $(id);
    if (!canvas || noMotion) return;
    const ctx = canvas.getContext('2d');
    let W, H, pts = [];

    function resize() {
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    }
    resize();
    new ResizeObserver(resize).observe(canvas);

    function mkPt() {
      return {
        x: Math.random() * W,
        y: H + 10 + Math.random() * 30,
        r: Math.random() * 2.2 + 0.6,
        vy: -(Math.random() * 0.5 + 0.2),
        vx: (Math.random() - 0.5) * 0.35,
        op: Math.random() * 0.45 + 0.1,
        col: palette[Math.floor(Math.random() * palette.length)],
        life: 0,
        maxLife: 0
      };
    }
    function initPt(p) {
      Object.assign(p, mkPt());
      p.maxLife = Math.abs(H / p.vy);
      return p;
    }

    const cnt = Math.min(50, Math.floor((canvas.offsetWidth * canvas.offsetHeight) / 13000));
    for (let i = 0; i < cnt; i++) {
      const p = initPt(mkPt());
      p.y = Math.random() * H;
      p.life = Math.floor(Math.random() * p.maxLife);
      pts.push(p);
    }

    let raf = null;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      pts.forEach(p => {
        p.y += p.vy; p.x += p.vx; p.life++;
        const prog = p.life / p.maxLife;
        const alpha = prog < 0.15 ? prog / 0.15 * p.op : prog > 0.75 ? (1 - prog) / 0.25 * p.op : p.op;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        if (p.life >= p.maxLife) initPt(p);
      });
      raf = requestAnimationFrame(draw);
    }
    draw();

    const vis = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!raf) draw(); }
      else { cancelAnimationFrame(raf); raf = null; }
    });
    vis.observe(canvas);
  }

  initParticles('#particleCanvas', ['#468432','#9AD872','#FFEF91','#FFA02E','#c8e8a0']);
  initParticles('#ctaCanvas',      ['#468432','#9AD872','#FFEF91','#FFA02E']);

  /* ── MOCKUP — simulate typing reply ──── */
  (function mockupInteraction() {
    const typing = $('.ac-typing');
    const chat = $('.app-chat');
    if (!typing || !chat) return;

    // After 3s, replace typing with a real AI response
    setTimeout(() => {
      if (!typing.parentElement) return;
      const row = typing.closest('.ac-row');
      row.querySelector('.ac-typing').outerHTML = `<div class="ac-bubble ac-bubble-ai">
        Konspekt va 12 ta test tayyor! 📚✅
      </div>`;

      // Then add a new question from user
      setTimeout(() => {
        const newMsg = document.createElement('div');
        newMsg.className = 'ac-row ac-user';
        newMsg.innerHTML = `
          <div class="ac-bubble ac-bubble-user" style="opacity:0;transform:translateY(8px);transition:all .4s ease">
            Birinchi bobni tushuntir
          </div>
          <div class="ac-av ac-av-user">U</div>`;
        chat.appendChild(newMsg);
        requestAnimationFrame(() => {
          const b = newMsg.querySelector('.ac-bubble');
          b.style.opacity = '1'; b.style.transform = '';
        });

        // Then AI types again
        setTimeout(() => {
          const aiRow = document.createElement('div');
          aiRow.className = 'ac-row ac-ai';
          aiRow.innerHTML = `
            <div class="ac-av ac-av-ai">AI</div>
            <div class="ac-bubble ac-bubble-ai ac-typing">
              <span class="td"></span><span class="td"></span><span class="td"></span>
            </div>`;
          chat.appendChild(aiRow);
          chat.scrollTop = chat.scrollHeight;
        }, 1000);
      }, 1200);
    }, 3000);
  })();

  /* ── TRUST STRIP stagger ─────────────── */
  const stripObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      $$('.strip-item').forEach((el, i) => setTimeout(() => el.classList.add('visible'), i * 80));
      stripObs.disconnect();
    });
  }, { threshold: 0.3 });
  const strip = $('.trust-strip');
  if (strip) stripObs.observe(strip);

  /* ── HERO BADGE glow pulse once ────────── */
  const badge = $('.hero-badge');
  if (badge) {
    setTimeout(() => {
      badge.style.transition = 'box-shadow .4s ease';
      badge.style.boxShadow = '0 0 0 6px rgba(154,216,114,0.12), 0 0 32px rgba(154,216,114,0.08)';
      setTimeout(() => badge.style.boxShadow = '', 1000);
    }, 2000);
  }

})();

/* ══════════════════════════════
   MOCKUP INTERACTIVITY
══════════════════════════════ */
(function() {
  // Tab switching — sidebar nav items
  const tabNavItems = document.querySelectorAll('[data-tab-nav]');
  const tabContents = document.querySelectorAll('.app-tab-content');
  const mbTabs = document.querySelectorAll('.mb-tab[data-tab]');

  function switchTab(tabId) {
    tabContents.forEach(t => t.classList.remove('active'));
    tabNavItems.forEach(n => n.classList.remove('ani'));
    mbTabs.forEach(t => t.classList.remove('active'));

    const content = document.getElementById('tab-' + tabId);
    if (content) content.classList.add('active');

    tabNavItems.forEach(n => { if (n.dataset.tabNav === tabId) n.classList.add('ani'); });
    mbTabs.forEach(t => { if (t.dataset.tab === tabId) t.classList.add('active'); });
  }

  tabNavItems.forEach(item => {
    item.addEventListener('click', () => switchTab(item.dataset.tabNav));
  });
  mbTabs.forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // Chat interaction
  const chatInput = document.getElementById('chatInput');
  const chatSend  = document.getElementById('chatSend');
  const appChat   = document.getElementById('appChat');

  const aiReplies = [
    'Bu mavzu juda qiziqarli! Tushuntirib beraman... 📚',
    'Ajoyib savol! Materialingizda bu haqda ko\'proq ma\'lumot bor.',
    'Ha, to\'g\'ri tushundingiz! Qo\'shimcha misollar keltiraymi?',
    'Keling, batafsil ko\'rib chiqamiz. Birinchidan...',
    'Konspektni ko\'rdingizmi? U erda bu mavzu yaxshi yoritilgan ✅'
  ];
  let replyIdx = 0;

  function sendMessage() {
    if (!chatInput || !appChat) return;
    const text = chatInput.value.trim();
    if (!text) return;

    // User message
    const userRow = document.createElement('div');
    userRow.className = 'ac-row ac-user';
    userRow.innerHTML = `<div class="ac-bubble ac-bubble-user">${text}</div><div class="ac-av ac-av-user">U</div>`;
    appChat.appendChild(userRow);
    chatInput.value = '';

    // Scroll
    appChat.scrollTop = appChat.scrollHeight;

    // AI typing
    setTimeout(() => {
      const typingRow = document.createElement('div');
      typingRow.className = 'ac-row ac-ai';
      typingRow.innerHTML = '<div class="ac-av ac-av-ai">AI</div><div class="ac-bubble ac-bubble-ai ac-typing"><span class="td"></span><span class="td"></span><span class="td"></span></div>';
      appChat.appendChild(typingRow);
      appChat.scrollTop = appChat.scrollHeight;

      setTimeout(() => {
        typingRow.querySelector('.ac-typing').outerHTML =
          `<div class="ac-bubble ac-bubble-ai">${aiReplies[replyIdx % aiReplies.length]}</div>`;
        replyIdx++;
        appChat.scrollTop = appChat.scrollHeight;
      }, 1200);
    }, 400);
  }

  chatSend?.addEventListener('click', sendMessage);
  chatInput?.addEventListener('keydown', e => { if (e.key === 'Enter') sendMessage(); });

  // Window controls — just visual feedback
  document.getElementById('mockClose')?.addEventListener('click', function() {
    const browser = document.getElementById('mockupBrowser');
    if (browser) {
      browser.style.transition = 'opacity .3s, transform .3s';
      browser.style.opacity = '0';
      browser.style.transform = 'scale(0.97)';
      setTimeout(() => {
        browser.style.opacity = '1';
        browser.style.transform = '';
      }, 600);
    }
  });
  document.getElementById('mockMax')?.addEventListener('click', function() {
    const mockup = document.querySelector('.hero-mockup');
    if (mockup) {
      mockup.style.transition = 'transform .4s cubic-bezier(.16,1,.3,1)';
      mockup.style.transform = mockup.style.transform ? '' : 'scale(1.02)';
    }
  });

})();

/* ══════════════════════════════
   NAV ACTIVE STATE
══════════════════════════════ */
(function() {
  const style = document.createElement('style');
  style.textContent = '.nav-a-active{color:var(--text)!important}.nav-a-active::after{transform:scaleX(1)!important}';
  document.head.appendChild(style);
})();
