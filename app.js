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
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    scenes.forEach(el => io.observe(el));
    revealEls.forEach(el => io.observe(el));
  }

  const fill = document.querySelector('.progress__fill');
  const bar = document.querySelector('.topbar');
  let ticking = false;

  const onScroll = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    if (fill) fill.style.transform = 'scaleX(' + (max > 0 ? doc.scrollTop / max : 0) + ')';
    if (bar) bar.classList.toggle('is-scrolled', doc.scrollTop > 48);
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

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
    }, { threshold: 0.5 });
    sections.forEach(s => so.observe(s));
  }
})();
