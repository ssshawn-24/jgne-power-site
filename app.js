(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealEls = document.querySelectorAll('[data-reveal]');
  const scenes = document.querySelectorAll('.scene, .hero, .visit, .pagehead');

  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('in'));
    scenes.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      }
    }, { rootMargin: '0px 0px 60px 0px', threshold: 0.01 });
    scenes.forEach(el => io.observe(el));
    revealEls.forEach(el => io.observe(el));
  }

  /* ── Scroll progress, sticky topbar, back-to-top ── */
  const fill = document.querySelector('.progress__fill');
  const bar = document.querySelector('.topbar');
  const backtop = document.createElement('button');
  backtop.type = 'button';
  backtop.className = 'backtop';
  backtop.setAttribute('aria-label', 'Back to top');
  backtop.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M4 7l4-4 4 4"/></svg><span>Top</span>';
  backtop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  document.body.appendChild(backtop);

  let ticking = false;
  const onScroll = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    if (fill) fill.style.transform = 'scaleX(' + (max > 0 ? doc.scrollTop / max : 0) + ')';
    if (bar) bar.classList.toggle('is-scrolled', doc.scrollTop > 48);
    backtop.classList.toggle('is-visible', doc.scrollTop > 540);
    backtop.classList.toggle('is-near-bottom', max > 0 && (max - doc.scrollTop) < 120);
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  /* ── Homepage chapter rail ── */
  const railLinks = Array.from(document.querySelectorAll('.rail a'));
  if (railLinks.length && 'IntersectionObserver' in window) {
    const linkById = new Map(railLinks.map(a => [a.getAttribute('href').slice(1), a]));
    const sections = document.querySelectorAll('[data-section]');
    const so = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          railLinks.forEach(a => a.classList.remove('is-active'));
          const active = linkById.get(entry.target.id);
          if (active) active.classList.add('is-active');
        }
      }
    }, { threshold: 0.4 });
    sections.forEach(s => so.observe(s));
  }

  /* ── Responsive mobile drawer menu (progressive enhancement across all pages) ── */
  const header = document.querySelector('.topbar');
  const nav = header && header.querySelector('.nav');
  if (header && nav) {
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nav__toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'mobile-nav-drawer');
    toggle.innerHTML = '<span>Menu</span><span class="nav__toggle-bars" aria-hidden="true"><i></i><i></i></span>';
    header.appendChild(toggle);

    const drawer = document.createElement('div');
    drawer.id = 'mobile-nav-drawer';
    drawer.className = 'nav-drawer';
    drawer.setAttribute('aria-hidden', 'true');

    const linksWrap = document.createElement('nav');
    linksWrap.className = 'nav-drawer__links';
    linksWrap.setAttribute('aria-label', 'Mobile navigation');

    const topLinks = nav.querySelectorAll(':scope > a, :scope > .nav__group > a');
    topLinks.forEach((a, idx) => {
      const clone = document.createElement('a');
      clone.href = a.getAttribute('href');
      if (a.getAttribute('aria-current')) clone.setAttribute('aria-current', a.getAttribute('aria-current'));
      const label = a.textContent.trim();
      clone.innerHTML = label + '<span>0' + (idx + 1) + '</span>';
      linksWrap.appendChild(clone);

      const group = a.closest('.nav__group');
      if (group) {
        const subLinks = group.querySelectorAll('.nav__sub a');
        if (subLinks.length) {
          const subWrap = document.createElement('div');
          subWrap.className = 'nav-drawer__sub';
          subLinks.forEach(sa => {
            const sc = document.createElement('a');
            sc.href = sa.getAttribute('href');
            sc.textContent = sa.textContent.replace(/^\d+\s*/, '').trim();
            subWrap.appendChild(sc);
          });
          linksWrap.appendChild(subWrap);
        }
      }
    });

    const foot = document.createElement('div');
    foot.className = 'nav-drawer__foot';
    foot.innerHTML = '<span>Zaozhuang, Shandong · Direct line</span><a href="mailto:260028@goldencell.biz">260028@goldencell.biz</a><a href="tel:+8618366671932">+86 183 6667 1932</a>';

    drawer.appendChild(linksWrap);
    drawer.appendChild(foot);
    document.body.appendChild(drawer);

    const setOpen = open => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('span').textContent = open ? 'Close' : 'Menu';
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      document.body.classList.toggle('nav-locked', open);
    };

    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    drawer.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('is-open')) setOpen(false); });
    window.addEventListener('resize', () => { if (window.innerWidth > 768 && drawer.classList.contains('is-open')) setOpen(false); });
  }

  /* ── Copy-to-clipboard helper ── */
  const copyText = async (text, btn) => {
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (_) {}
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (_) {}
    }
    if (ok && btn) {
      const orig = btn.dataset.origLabel || btn.textContent;
      btn.dataset.origLabel = orig;
      btn.textContent = 'Copied ✓';
      btn.classList.add('is-copied');
      clearTimeout(btn._t);
      btn._t = setTimeout(() => {
        btn.textContent = orig;
        btn.classList.remove('is-copied');
      }, 1800);
    }
  };

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-copy]');
    if (btn) copyText(btn.dataset.copy, btn);
  });

  window.JGNE = { copyText };

  /* ── Subtle KPI count-up on .figure__num ── */
  const figNums = document.querySelectorAll('.figure__num');
  if (figNums.length && !reduce && 'IntersectionObserver' in window) {
    const animateNum = el => {
      const first = el.firstChild;
      if (!first || first.nodeType !== 3) return;
      const raw = first.textContent.trim();
      const target = parseFloat(raw);
      if (Number.isNaN(target)) return;
      const decimals = (raw.split('.')[1] || '').length;
      const padZero = raw.startsWith('0') && raw.length > 1 && !raw.includes('.');
      const dur = 850;
      const start = performance.now();
      const step = now => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = target * eased;
        let out = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
        if (padZero && out.length < raw.length) out = out.padStart(raw.length, '0');
        first.textContent = out;
        if (t < 1) requestAnimationFrame(step);
        else first.textContent = raw;
      };
      requestAnimationFrame(step);
    };
    const fio = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          animateNum(entry.target);
          fio.unobserve(entry.target);
        }
      }
    }, { threshold: 0.35 });
    figNums.forEach(n => fio.observe(n));
  }

  /* ── Site-wide Quick Search / Command Palette (Ctrl+K / ⌘K) ── */
  const inSubdir = /\/(products|news)\//.test(window.location.pathname);
  const base = inSubdir ? '../' : '';
  const searchIndex = [
    { title: 'Products — 18650 & 26650 Cell Range', sub: 'Three types, scale blueprint, spec comparison matrix', tag: 'Page', url: base + 'products.html' },
    { title: 'Interactive Cell Selector', sub: 'Match runtime, 10C load, high-temp or cold duty', tag: 'Tool', url: base + 'products.html#selector' },
    { title: 'Pack Configuration Estimator (S × P)', sub: 'Calculate cell count, nominal voltage, Wh and mass', tag: 'Tool', url: base + 'products.html#selector' },
    { title: 'Capacity Type — 18650 & 26650', sub: 'Energy-first builds for lighting, storage & standby', tag: 'Product', url: base + 'products/capacity.html' },
    { title: 'High-Rate Type — 10C LFP 26650', sub: 'Load-first builds for robotics, AGV & power tools', tag: 'Product', url: base + 'products/high-rate.html' },
    { title: 'High-Temperature Type — 18650 & 26650', sub: 'Heat-tolerant builds for passive outdoor & vehicle packs', tag: 'Product', url: base + 'products/high-temperature.html' },
    { title: 'Enquiry Brief Builder & Plant Contact', sub: 'Cell samples, custom pack specs, Zaozhuang plant visits', tag: 'Contact', url: base + 'contact.html#builder' },
    { title: 'About JGNE Power (精工能源)', sub: '2.5 GWh Zaozhuang base, 700+ patents, 14+ standards', tag: 'Company', url: base + 'about.html' },
    { title: 'News — Notes from the line', sub: 'Engineering notes on cells, selection, quality & materials', tag: 'Notes', url: base + 'news.html' },
    { title: '10C LFP 26650 open for samples', sub: 'Series-production cells, rate curves and pack options', tag: 'Note', url: base + 'news/10c-lfp-26650-samples.html' },
    { title: '18650 or 26650: choose by duty', sub: 'How enclosure geometry and current load decide the can', tag: 'Note', url: base + 'news/18650-or-26650.html' },
    { title: 'Inspection before the pack', sub: 'Full-cycle quality gates before module welding', tag: 'Note', url: base + 'news/inspection-before-pack.html' },
    { title: 'LFP or NCM', sub: 'Comparing cycle life, thermal margin and energy per kg', tag: 'Note', url: base + 'news/lfp-or-ncm.html' },
    { title: 'Since 2008, one site', sub: 'Cathode to pack under one roof in Zaozhuang', tag: 'Note', url: base + 'news/five-years-zaozhuang.html' },
    { title: 'Forty markets', sub: 'UL1642, UN38.3, IEC 62133, CE, TÜV & SGS documents', tag: 'Note', url: base + 'news/forty-countries.html' }
  ];

  if (nav) {
    const searchBtn = document.createElement('button');
    searchBtn.type = 'button';
    searchBtn.className = 'nav__search';
    searchBtn.setAttribute('aria-label', 'Quick search (Ctrl+K)');
    searchBtn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.8"/><path d="M10.8 10.8 14 14"/></svg><span>Search</span><kbd>⌘K</kbd>';
    nav.appendChild(searchBtn);

    const modal = document.createElement('div');
    modal.className = 'cmdk';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Quick site search');
    modal.innerHTML =
      '<div class="cmdk__box">' +
        '<div class="cmdk__head">' +
          '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.8"/><path d="M10.8 10.8 14 14"/></svg>' +
          '<input type="text" id="cmdk-input" placeholder="Jump to cells, 10C, pack estimator, notes, contact..." autocomplete="off">' +
          '<button type="button" class="cmdk__close" aria-label="Close search">Esc</button>' +
        '</div>' +
        '<div class="cmdk__list" id="cmdk-list"></div>' +
        '<div class="cmdk__foot"><span>↑↓ Navigate · Enter Open</span><span>JGNE Power Quick Jump</span></div>' +
      '</div>';
    document.body.appendChild(modal);

    const input = modal.querySelector('#cmdk-input');
    const list = modal.querySelector('#cmdk-list');
    const closeBtn = modal.querySelector('.cmdk__close');
    let focusIdx = 0;
    let filtered = searchIndex.slice();

    const renderList = () => {
      const q = input.value.trim().toLowerCase();
      filtered = q
        ? searchIndex.filter(it => (it.title + ' ' + it.sub + ' ' + it.tag).toLowerCase().includes(q))
        : searchIndex.slice(0, 8);
      focusIdx = 0;
      if (!filtered.length) {
        list.innerHTML = '<div class="cmdk__empty">No matching pages or tools. Try "10C", "26650", "pack", or "contact".</div>';
        return;
      }
      list.innerHTML = filtered.map((it, i) =>
        '<button type="button" class="cmdk__item' + (i === 0 ? ' is-focus' : '') + '" data-idx="' + i + '">' +
          '<span class="cmdk__item-main"><b>' + it.title + '</b><small>' + it.sub + '</small></span>' +
          '<span class="cmdk__tag">' + it.tag + '</span>' +
        '</button>'
      ).join('');
    };

    const setModal = open => {
      modal.classList.toggle('is-open', open);
      document.body.classList.toggle('nav-locked', open);
      if (open) {
        input.value = '';
        renderList();
        setTimeout(() => input.focus(), 20);
      }
    };

    searchBtn.addEventListener('click', () => setModal(true));
    closeBtn.addEventListener('click', () => setModal(false));
    modal.addEventListener('click', e => {
      if (e.target === modal) setModal(false);
      const item = e.target.closest('.cmdk__item');
      if (item) {
        const hit = filtered[Number(item.dataset.idx)];
        if (hit) window.location.href = hit.url;
      }
    });
    input.addEventListener('input', renderList);
    input.addEventListener('keydown', e => {
      const items = list.querySelectorAll('.cmdk__item');
      if (!items.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        focusIdx = (focusIdx + 1) % items.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        focusIdx = (focusIdx - 1 + items.length) % items.length;
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const hit = filtered[focusIdx];
        if (hit) window.location.href = hit.url;
        return;
      } else {
        return;
      }
      items.forEach((el, i) => el.classList.toggle('is-focus', i === focusIdx));
      items[focusIdx].scrollIntoView({ block: 'nearest' });
    });

    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setModal(!modal.classList.contains('is-open'));
      } else if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        setModal(false);
      }
    });
  }

  /* ── Article Companion Bar (all 6 news/*.html pages) ── */
  const articleEl = document.querySelector('.article');
  if (articleEl && /\/news\/[^/]+\.html/.test(window.location.pathname)) {
    const notes = [
      { slug: '10c-lfp-26650-samples.html', title: '10C LFP 26650 open for samples' },
      { slug: '18650-or-26650.html', title: '18650 or 26650: choose by duty' },
      { slug: 'inspection-before-pack.html', title: 'Inspection before the pack' },
      { slug: 'lfp-or-ncm.html', title: 'LFP or NCM' },
      { slug: 'five-years-zaozhuang.html', title: 'Since 2008, one site' },
      { slug: 'forty-countries.html', title: 'Forty markets' }
    ];
    const currentSlug = window.location.pathname.split('/').pop();
    const idx = notes.findIndex(n => n.slug === currentSlug);
    if (idx !== -1) {
      const prev = notes[(idx - 1 + notes.length) % notes.length];
      const next = notes[(idx + 1) % notes.length];
      const comp = document.createElement('div');
      comp.className = 'article-companion';
      comp.innerHTML =
        '<div class="article-share">' +
          '<span class="mono">Share or save this note</span>' +
          '<button type="button" class="copy-btn" data-copy="' + window.location.href + '">Copy article link</button>' +
        '</div>' +
        '<div class="article-nav">' +
          '<a href="' + prev.slug + '"><span>← Previous note</span><b>' + prev.title + '</b></a>' +
          '<a href="' + next.slug + '"><span>Next note →</span><b>' + next.title + '</b></a>' +
        '</div>' +
        '<div class="article-cta">' +
          '<p>Evaluating 18650 or 26650 cells for your pack? Match your duty or estimate an S×P build in seconds.</p>' +
          '<a class="btn btn--primary btn--sm" href="../products.html#selector">Open Cell Selector →</a>' +
        '</div>';
      const back = articleEl.querySelector('.article__back');
      if (back) articleEl.insertBefore(comp, back);
      else articleEl.appendChild(comp);
    }
  }
})();

/* ── 询价 brief + 邮件表单（合并自本地版） ── */
(() => {
  const picker = document.querySelector('.brief');
  const summary = document.getElementById('briefSummary');
  const sendBtn = document.getElementById('briefSend');
  const form = document.getElementById('briefForm');
  const context = document.getElementById('cformContext');
  const status = document.getElementById('cformStatus');
  const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
  const message = form ? form.querySelector('textarea[name="message"]') : null;
  const nameInput = form ? form.querySelector('input[name="name"]') : null;
  if (!picker || !summary || !sendBtn || !form) return;

  const base = 'mailto:260028@goldencell.biz';

  const values = () => {
    const pick = (name) => {
      const input = picker.querySelector(`input[name="${name}"]:checked`);
      return input ? input.value : '';
    };
    return [pick('format'), pick('chem'), pick('type'), pick('vol')];
  };

  const q = new URLSearchParams(window.location.search);
  const packConfig = (q.get('config') || '').trim();

  const template = (v) => {
    const lines = [
      `Format: ${v[0]}`,
      `Chemistry: ${v[1]}`,
      `Type: ${v[2]}`,
      `Volume: ${v[3]}`
    ];
    if (packConfig) lines.push('', `Pack target: ${packConfig}`);
    return lines.join('\n');
  };

  let last = '';

  const render = () => {
    const v = values();
    summary.innerHTML = `<b>${v[0]}</b>` + v.join(' · ').slice(v[0].length);
    if (context) context.textContent = v.join(' · ') + (packConfig ? ` · ${packConfig}` : '');
    if (message) {
      const current = message.value.trim();
      if (current === '' || current === last.trim()) message.value = template(v);
    }
    last = message ? message.value : '';
  };

  sendBtn.addEventListener('click', () => {
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (nameInput) setTimeout(() => nameInput.focus({ preventScroll: true }), 420);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const v = values();
    const name = (data.get('name') || '').toString().trim();
    const mail = (data.get('email') || '').toString().trim();
    if (!name || !mail) {
      form.reportValidity();
      return;
    }
    const msgText = (data.get('message') || '').toString().trim();
    const hasSpecBlock = /^Format:/i.test(msgText);
    const bodyLines = [
      `Name: ${name}`,
      `Company: ${(data.get('company') || '').toString().trim()}`,
      `Email: ${mail}`
    ];
    if (!hasSpecBlock) {
      bodyLines.push(
        `Format: ${v[0]}`,
        `Chemistry: ${v[1]}`,
        `Type: ${v[2]}`,
        `Volume: ${v[3]}`
      );
      if (packConfig) bodyLines.push(`Pack target: ${packConfig}`);
    }
    if (msgText) bodyLines.push('', msgText);
    const body = bodyLines.join('\n');
    const subject = `Cell enquiry — ${v[0]} ${v[1]} · ${name}`;
    const mailto = `${base}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    // 未配置端点时退回邮件客户端
    const endpoint = (form.dataset.endpoint || '').trim();
    if (!endpoint) {
      window.location.href = mailto;
      return;
    }

    const label = submitBtn ? submitBtn.querySelector('.btn__label') : null;
    if (label) label.textContent = 'Sending';
    if (submitBtn) submitBtn.disabled = true;
    if (status) status.hidden = true;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          format: v[0],
          chemistry: v[1],
          type: v[2],
          volume: v[3],
          name,
          company: (data.get('company') || '').toString().trim(),
          email: mail,
          message: (data.get('message') || '').toString().trim(),
          website: (data.get('website') || '').toString()
        })
      });
      if (!res.ok) throw new Error(`http_${res.status}`);
      form.reset();
      render();
      if (status) {
        status.textContent = 'Received. We reply within one working day.';
        status.dataset.kind = 'ok';
        status.hidden = false;
      }
    } catch (err) {
      if (status) {
        status.innerHTML = 'Could not reach the server. <a href="' + mailto + '">Send it by email instead</a>.';
        status.dataset.kind = 'warn';
        status.hidden = false;
      }
    } finally {
      if (label) label.textContent = 'Send by email';
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  picker.addEventListener('change', render);
  render();

  // 从产品页 URL 预填 brief（format / chem / type / vol）
  const norm = (s) => (s || '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/\btype\b/g, '').replace(/\s+/g, '').trim();
  const setRadio = (name, val) => {
    const want = norm(val);
    if (!want) return;
    const inputs = picker.querySelectorAll(`input[name="${name}"]`);
    for (const inp of inputs) {
      const have = norm(inp.value);
      if (have && (have === want || want.indexOf(have) === 0)) { inp.checked = true; render(); return; }
    }
  };
  setRadio('format', q.get('format'));
  setRadio('chem', q.get('chem'));
  setRadio('type', q.get('type'));
  setRadio('vol', q.get('vol'));
})();
