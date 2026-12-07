/* ============================================================
   Sujal Shah — Portfolio · main.js
   Particles · typing · nav · reveal · GitHub · contact form
   ============================================================ */
(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Particles background ---------------- */
  const canvas = document.getElementById('particles');
  if (canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext('2d');
    let particles = [];
    let w, h, rafId;
    const mouse = { x: null, y: null };

    const resize = () => {
      w = canvas.width = canvas.offsetWidth;
      h = canvas.height = canvas.offsetHeight;
      const count = Math.min(90, Math.floor((w * h) / 16000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.8 + 0.6,
        c: Math.random() > 0.72 ? '34,34,34' : '182,140,85',
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.c},0.4)`;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x, dy = p.y - q.y;
          const dist = dx * dx + dy * dy;
          if (dist < 120 * 120) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(34,34,34,${0.08 * (1 - dist / (120 * 120))})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        if (mouse.x !== null) {
          const dx = p.x - mouse.x, dy = p.y - mouse.y;
          const dist = dx * dx + dy * dy;
          if (dist < 160 * 160) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(182,140,85,${0.14 * (1 - dist / (160 * 160))})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    const hero = canvas.parentElement;
    hero.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    });
    hero.addEventListener('mouseleave', () => { mouse.x = mouse.y = null; });

    // Pause when hero is off-screen (performance)
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { if (!rafId) draw(); }
      else { cancelAnimationFrame(rafId); rafId = null; }
    }).observe(canvas);

    window.addEventListener('resize', resize, { passive: true });
    resize();
    draw();
  }

  /* ---------------- Typing effect ---------------- */
  const typingEl = document.getElementById('typingText');
  if (typingEl) {
    const phrases = ['Web Developer', 'Software Developer', 'Tech Enthusiast', 'Problem Solver'];
    let pi = 0, ci = 0, deleting = false;

    const tick = () => {
      const phrase = phrases[pi];
      typingEl.textContent = phrase.slice(0, ci);
      let delay;

      if (!deleting) {
        ci++;
        delay = 70 + Math.random() * 60;
        if (ci > phrase.length) { deleting = true; delay = 1800; }
      } else {
        ci--;
        delay = 38;
        if (ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; delay = 450; }
      }
      setTimeout(tick, prefersReducedMotion ? 0 : delay);
    };

    if (prefersReducedMotion) typingEl.textContent = phrases[0];
    else setTimeout(tick, 1400);
  }

  /* ---------------- Navbar ---------------- */
  const navbar = document.getElementById('navbar');
  const navToggle = document.getElementById('navToggle');
  const navLinksWrap = document.getElementById('navLinks');
  const navLinks = document.querySelectorAll('.nav-link');
  const backToTop = document.getElementById('backToTop');

  const onScroll = () => {
    const y = window.scrollY;
    navbar.classList.toggle('scrolled', y > 40);
    backToTop.classList.toggle('show', y > 600);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  navToggle.addEventListener('click', () => {
    const open = navLinksWrap.classList.toggle('open');
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  });

  navLinksWrap.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      navLinksWrap.classList.remove('open');
      navToggle.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
  });

  backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' }));

  // Active link highlighting
  const sections = [...document.querySelectorAll('section[id]')];
  const linkFor = (id) => document.querySelector(`.nav-link[href="#${id}"]`);
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navLinks.forEach((l) => l.classList.remove('active'));
        const link = linkFor(entry.target.id);
        if (link) link.classList.add('active');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => sectionObserver.observe(s));

  /* ---------------- Scroll reveal ---------------- */
  const revealEls = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 0.08}s`;
    revealObserver.observe(el);
  });

  /* ---------------- Achievement score count-up ---------------- */
  const achNums = document.querySelectorAll('.ach-num[data-count]');
  if (achNums.length) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        countObserver.unobserve(el);
        const target = parseFloat(el.dataset.count);
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        if (reducedMotion || Number.isNaN(target)) {
          el.textContent = target.toFixed(decimals);
          return;
        }
        const duration = 1400;
        const start = performance.now();
        const tick = (now) => {
          const p = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
          el.textContent = (target * eased).toFixed(decimals);
          if (p < 1) requestAnimationFrame(tick);
          else el.textContent = target.toFixed(decimals);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.5 });
    achNums.forEach((el) => countObserver.observe(el));
  }

  /* ---------------- Scroll progress bar ---------------- */
  const progressBar = document.getElementById('scrollProgress');
  if (progressBar) {
    const updateProgress = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      progressBar.style.width = max > 0 ? `${(h.scrollTop / max) * 100}%` : '0%';
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  /* ---------------- Cursor glow follower ---------------- */
  const cursorGlow = document.getElementById('cursorGlow');
  if (cursorGlow && !prefersReducedMotion && window.matchMedia('(hover: hover)').matches) {
    let gx = 0, gy = 0, cx = 0, cy = 0, glowRaf = null;
    const renderGlow = () => {
      cx += (gx - cx) * 0.12;
      cy += (gy - cy) * 0.12;
      cursorGlow.style.transform = `translate(${cx}px, ${cy}px)`;
      glowRaf = Math.abs(gx - cx) + Math.abs(gy - cy) > 0.5 ? requestAnimationFrame(renderGlow) : null;
    };
    window.addEventListener('mousemove', (e) => {
      gx = e.clientX; gy = e.clientY;
      document.body.classList.add('has-cursor');
      if (!glowRaf) glowRaf = requestAnimationFrame(renderGlow);
    }, { passive: true });
  }

  /* ---------------- 3D tilt on project cards ---------------- */
  if (!prefersReducedMotion && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.project-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `rotateY(${px * 10}deg) rotateX(${py * -10}deg) translateY(-6px) scale(1.02)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }

  /* ---------------- Ghost section titles ---------------- */
  document.querySelectorAll('.section-head').forEach((head) => {
    const title = head.querySelector('.section-title');
    if (!title) return;
    const ghost = document.createElement('span');
    ghost.className = 'section-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.textContent = title.textContent.trim().split(/\s+/).pop();
    head.prepend(ghost);
  });

  /* ---------------- Spotlight hover (explore cards) ---------------- */
  document.querySelectorAll('.explore-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  /* ---------------- GitHub integration ---------------- */
  const GH_USER = 'sujal74-cell';
  const ghStats = document.getElementById('ghStats');
  const ghRepos = document.getElementById('ghRepos');
  const ghAvatar = document.getElementById('ghAvatar');
  const ghName = document.getElementById('ghName');

  const LANG_COLORS = {
    JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', HTML: '#e34c26',
    CSS: '#563d7c', Java: '#b07219', C: '#555555', 'C++': '#f34b7d', PHP: '#4F5D95',
    Shell: '#89e051', Go: '#00ADD8', Rust: '#dea584', Jupyter: '#DA5B0B',
  };

  const fetchGitHub = async () => {
    try {
      const [userRes, repoRes] = await Promise.all([
        fetch(`https://api.github.com/users/${GH_USER}`),
        fetch(`https://api.github.com/users/${GH_USER}/repos?sort=updated&per_page=6`),
      ]);
      if (!userRes.ok || !repoRes.ok) throw new Error('GitHub API unavailable');

      const user = await userRes.json();
      const repos = await repoRes.json();

      if (user.avatar_url) {
        ghAvatar.src = user.avatar_url;
        ghAvatar.alt = `${user.name || GH_USER}'s GitHub avatar`;
        ghAvatar.hidden = false;
      }
      if (user.name) ghName.textContent = user.name;

      ghStats.innerHTML = `
        <span class="gh-stat"><strong>${user.public_repos}</strong>Repositories</span>
        <span class="gh-stat"><strong>${user.followers}</strong>Followers</span>
        <span class="gh-stat"><strong>${user.following}</strong>Following</span>`;

      if (!Array.isArray(repos) || repos.length === 0) {
        ghRepos.innerHTML = '<p class="gh-error">No public repositories yet — check back soon!</p>';
        return;
      }

      ghRepos.innerHTML = repos.map((r) => `
        <a class="repo-card" href="${r.html_url}" target="_blank" rel="noopener noreferrer">
          <div class="repo-top">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"/></svg>
            <span class="repo-name">${r.name}</span>
          </div>
          <p class="repo-desc">${r.description ? escapeHtml(r.description) : 'No description provided.'}</p>
          <div class="repo-meta">
            ${r.language ? `<span><span class="lang-dot" style="background:${LANG_COLORS[r.language] || '#B68C55'}"></span>${r.language}</span>` : ''}
            <span>★ ${r.stargazers_count}</span>
            <span>⑂ ${r.forks_count}</span>
          </div>
        </a>`).join('');
    } catch (err) {
      ghStats.innerHTML = '';
      ghRepos.innerHTML = `<p class="gh-error">Couldn't load GitHub data right now — visit <a href="https://github.com/${GH_USER}" target="_blank" rel="noopener noreferrer" style="color:var(--blue)">github.com/${GH_USER}</a> directly.</p>`;
    }
  };

  const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Lazy-load GitHub data when section nears viewport
  const ghSection = document.getElementById('github');
  if (ghSection) {
    const ghObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        fetchGitHub();
        ghObserver.disconnect();
      }
    }, { rootMargin: '300px' });
    ghObserver.observe(ghSection);
  }

  /* ---------------- Contact form ---------------- */
  const form = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');
  const CONTACT_EMAIL = 'sujalshah220422@gmail.com';

  const validators = {
    name: (v) => v.trim().length >= 2 || 'Please enter your name (min 2 characters).',
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Please enter a valid email address.',
    subject: (v) => v.trim().length >= 3 || 'Please enter a subject (min 3 characters).',
    message: (v) => v.trim().length >= 10 || 'Please write a message (min 10 characters).',
  };

  const fields = ['name', 'email', 'subject', 'message'].map((key) => ({
    key,
    input: form.querySelector(`[name="${key}"]`),
    error: document.getElementById('err' + key[0].toUpperCase() + key.slice(1)),
  }));

  const validateField = ({ key, input, error }) => {
    const result = validators[key](input.value);
    const ok = result === true;
    input.classList.toggle('invalid', !ok);
    error.textContent = ok ? '' : result;
    return ok;
  };

  fields.forEach((f) => {
    f.input.addEventListener('blur', () => validateField(f));
    f.input.addEventListener('input', () => {
      if (f.input.classList.contains('invalid')) validateField(f);
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const allValid = fields.map(validateField).every(Boolean);
    if (!allValid) {
      formStatus.textContent = 'Please fix the highlighted fields.';
      formStatus.className = 'form-status error';
      return;
    }

    const data = Object.fromEntries(fields.map((f) => [f.key, f.input.value.trim()]));

    // Opens the visitor's email client with the message pre-filled.
    const body = `Hi Sujal,%0D%0A%0D%0A${encodeURIComponent(data.message)}%0D%0A%0D%0A— ${encodeURIComponent(data.name)} (${encodeURIComponent(data.email)})`;
    const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('[Portfolio] ' + data.subject)}&body=${body}`;
    window.location.href = mailto;

    formStatus.textContent = 'Opening your email app to send the message… Thank you!';
    formStatus.className = 'form-status success';
    form.reset();
    setTimeout(() => { formStatus.textContent = ''; }, 6000);
  });

  /* ---------------- Photo gallery lightbox ---------------- */
  const lightbox = document.getElementById('lightbox');
  if (lightbox) {
    const lbImg = document.getElementById('lbImg');
    const lbCaption = document.getElementById('lbCaption');
    const items = [...document.querySelectorAll('.gallery-item')];
    let current = 0;
    let lastFocus = null;

    const show = (i) => {
      current = (i + items.length) % items.length;
      const img = items[current].querySelector('img');
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCaption.textContent = items[current].dataset.caption || '';
    };

    const open = (i) => {
      lastFocus = document.activeElement;
      show(i);
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      document.getElementById('lbClose').focus();
    };

    const close = () => {
      lightbox.hidden = true;
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };

    items.forEach((item, i) => item.addEventListener('click', () => open(i)));
    document.getElementById('lbClose').addEventListener('click', close);
    document.getElementById('lbPrev').addEventListener('click', () => show(current - 1));
    document.getElementById('lbNext').addEventListener('click', () => show(current + 1));
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) close(); });

    document.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(current - 1);
      else if (e.key === 'ArrowRight') show(current + 1);
    });

    // swipe support
    let touchX = null;
    lightbox.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      touchX = null;
    }, { passive: true });
  }

  /* ---------------- Resume button ---------------- */
  const resumeBtn = document.getElementById('resumeBtn');
  if (resumeBtn) {
    // Check whether resume.pdf exists; if not, explain politely instead of a 404.
    fetch(resumeBtn.getAttribute('href'), { method: 'HEAD' })
      .then((res) => {
        if (!res.ok) throw new Error();
      })
      .catch(() => {
        resumeBtn.addEventListener('click', (e) => {
          e.preventDefault();
          alert('Resume coming soon! Add your resume as assets/resume.pdf to enable this download.');
        });
      });
  }

  /* ---------------- Footer year ---------------- */
  // (static © 2026 per design)
})();
