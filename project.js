/* ==========================================================================
   Shared Interactive Script for All Project Detail Pages
   (promptplan.html, ThunQ.html, and future project pages)
   Each module checks whether its DOM elements exist before binding so pages
   that omit optional components (e.g. Lightbox, Carousel, A/B tabs) never error.
   ========================================================================== */
(() => {
  'use strict';

  /* ===== 1. Copy Email (Footer) ===== */
  const copyBtn = document.getElementById('copy-email');
  const emailEl = document.getElementById('email-text');
  if (copyBtn && emailEl) {
    copyBtn.addEventListener('click', async () => {
      const email = emailEl.textContent.trim();
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const tmp = document.createElement('textarea');
        tmp.value = email;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      copyBtn.textContent = 'Copied!';
      setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 1800);
    });
  }

  /* ===== 2. Section Nav Scroll Spy ===== */
  const navLinks = [...document.querySelectorAll('.section-nav a')];
  if (navLinks.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const hash = '#' + entry.target.id;
          navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === hash);
          });
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });

    navLinks.forEach(link => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const target = document.querySelector(href);
      if (target) spy.observe(target);
    });
  }

  /* ===== 3. Reusable Tabs (Step tabs, A/B tabs, Feature tabs, etc.) ===== */
  function setupTabs(tablist, onChange) {
    if (!tablist) return;
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    if (!tabs.length) return;
    const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));

    function select(index, shouldFocus) {
      tabs.forEach((tab, j) => {
        const isActive = index === j;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
        tab.tabIndex = isActive ? 0 : -1;
        if (panels[j]) panels[j].hidden = !isActive;
      });
      if (tablist.scrollWidth > tablist.clientWidth + 2) {
        tabs[index].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
      if (shouldFocus) tabs[index].focus();
      if (onChange) onChange(index, panels[index]);
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i));
      tab.addEventListener('keydown', e => {
        let next = null;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) {
          e.preventDefault();
          select(next, true);
        }
      });
    });

    if (tablist.matches('.step-tabs, .feat-tabs') && !tablist.parentElement.classList.contains('tabs-scroll-wrap')) {
      const wrap = document.createElement('div');
      wrap.className = 'tabs-scroll-wrap';
      if (tablist.classList.contains('step-tabs')) wrap.classList.add('is-step');
      tablist.parentNode.insertBefore(wrap, tablist);
      wrap.appendChild(tablist);

      const mkBtn = (dir, label, path) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tabs-nav-btn ' + dir;
        btn.setAttribute('aria-label', label);
        btn.hidden = true;
        btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
        return btn;
      };
      const prevBtn = mkBtn('is-prev', 'Scroll tabs left', 'M15 18l-6-6 6-6');
      const nextBtn = mkBtn('is-next', 'Scroll tabs right', 'M9 18l6-6-6-6');
      wrap.append(prevBtn, nextBtn);

      const syncScrollState = () => {
        const maxScroll = tablist.scrollWidth - tablist.clientWidth;
        const canScroll = maxScroll > 2;
        const hasLeft = canScroll && tablist.scrollLeft > 4;
        const hasRight = canScroll && tablist.scrollLeft < maxScroll - 4;
        wrap.classList.toggle('has-scroll-left', hasLeft);
        wrap.classList.toggle('has-scroll-right', hasRight);
        prevBtn.hidden = !hasLeft;
        nextBtn.hidden = !hasRight;
      };

      prevBtn.addEventListener('click', () => {
        tablist.scrollBy({ left: -Math.max(150, tablist.clientWidth * 0.6), behavior: 'smooth' });
      });
      nextBtn.addEventListener('click', () => {
        tablist.scrollBy({ left: Math.max(150, tablist.clientWidth * 0.6), behavior: 'smooth' });
      });
      tablist.addEventListener('scroll', syncScrollState, { passive: true });
      window.addEventListener('resize', syncScrollState);
      if ('ResizeObserver' in window) new ResizeObserver(syncScrollState).observe(tablist);
      requestAnimationFrame(syncScrollState);
    }
  }

  document.querySelectorAll('.project-wrap [role="tablist"]').forEach(tablist => {
    setupTabs(tablist);
  });

  /* ===== 4. Accordion ===== */
  document.querySelectorAll('.acc').forEach(acc => {
    const head = acc.querySelector('.acc-head');
    if (!head) return;
    head.addEventListener('click', () => {
      const isOpen = head.getAttribute('aria-expanded') === 'true';
      head.setAttribute('aria-expanded', String(!isOpen));
      acc.classList.toggle('is-collapsed', isOpen);
    });
  });

  /* ===== 5. Lightbox (optional per page) ===== */
  const lb = document.getElementById('tq-lightbox') || document.querySelector('[data-lightbox]');
  let lbOpen = () => {};

  if (lb) {
    const lbImg = lb.querySelector('.tq-lb-img');
    const lbCount = lb.querySelector('.tq-lb-count');
    const lbClose = lb.querySelector('.tq-lb-close');
    const lbPrev = lb.querySelector('.tq-lb-prev');
    const lbNext = lb.querySelector('.tq-lb-next');
    let lbList = [];
    let lbIdx = 0;
    let lbOpener = null;

    function lbShow(i) {
      if (!lbList.length || !lbImg) return;
      lbIdx = (i + lbList.length) % lbList.length;
      const im = lbList[lbIdx];
      lbImg.src = im.currentSrc || im.src;
      lbImg.alt = im.alt || '';
      if (lbCount) lbCount.textContent = (lbIdx + 1) + ' / ' + lbList.length;
    }

    lbOpen = trigger => {
      const img = trigger && trigger.querySelector('img');
      if (!img) return;
      const group = trigger.closest('[data-lb-group]') || document;
      lbList = [...group.querySelectorAll('img')];
      if (!lbList.length) return;
      lbOpener = trigger;
      if (lbPrev) lbPrev.hidden = lbList.length < 2;
      if (lbNext) lbNext.hidden = lbList.length < 2;
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      lbShow(Math.max(0, lbList.indexOf(img)));
      if (lbClose) lbClose.focus();
    };

    function lbHide() {
      lb.hidden = true;
      document.body.style.overflow = '';
      if (lbImg) lbImg.removeAttribute('src');
      if (lbOpener) lbOpener.focus({ preventScroll: true });
    }

    if (lbClose) lbClose.addEventListener('click', lbHide);
    if (lbPrev) lbPrev.addEventListener('click', () => lbShow(lbIdx - 1));
    if (lbNext) lbNext.addEventListener('click', () => lbShow(lbIdx + 1));
    lb.addEventListener('click', e => {
      if (e.target === lb) lbHide();
    });

    document.addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') lbHide();
      else if (e.key === 'ArrowLeft' && lbList.length > 1) lbShow(lbIdx - 1);
      else if (e.key === 'ArrowRight' && lbList.length > 1) lbShow(lbIdx + 1);
      else if (e.key === 'Tab') {
        const focusables = [lbClose, lbPrev, lbNext].filter(b => b && !b.hidden);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    // Phone screens / clickable shot galleries
    document.querySelectorAll('.tq-shots').forEach(group => {
      group.addEventListener('click', e => {
        const shot = e.target.closest('.tq-shot');
        if (shot) lbOpen(shot);
      });
    });

    // Opt-in: [data-lb-group] ที่ไม่ใช่ carousel (hero, A/B, feature shots)
    const LB_ITEM = '.ver-img, .feat-shot, .hero-banner';
    document.querySelectorAll('[data-lb-group]:not(.car-track):not(.tq-shots)').forEach(group => {
      const items = group.matches(LB_ITEM) ? [group] : [...group.querySelectorAll(LB_ITEM)];
      items.forEach(el => {
        el.tabIndex = 0;
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', 'ขยายดูภาพ');
      });
      group.addEventListener('click', e => {
        const it = e.target.closest(LB_ITEM);
        if (it && (it === group || group.contains(it))) lbOpen(it);
      });
      group.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const it = e.target.closest(LB_ITEM);
        if (it && (it === group || group.contains(it))) {
          e.preventDefault();
          lbOpen(it);
        }
      });
    });

    // ให้ slide ใน carousel โฟกัสด้วยคีย์บอร์ดได้ (handler เปิด lightbox มีอยู่แล้วในโมดูล 6)
    document.querySelectorAll('.car-track[data-lb-group] .slide').forEach(s => {
      s.tabIndex = 0;
      s.setAttribute('role', 'button');
      s.setAttribute('aria-label', 'ขยายดูภาพ');
    });
  }

  /* ===== 6. Carousel (arrows, drag/swipe, thin scrollbar, optional lightbox) ===== */
  document.querySelectorAll('[data-carousel]').forEach(car => {
    const track = car.querySelector('.car-track');
    const prev = car.querySelector('.car-prev');
    const next = car.querySelector('.car-next');
    const bar = car.querySelector('.car-bar');
    const thumb = car.querySelector('.car-thumb');
    if (!track) return;

    const stepSize = () => {
      const slide = track.querySelector('.slide');
      if (!slide) return track.clientWidth;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return slide.getBoundingClientRect().width + gap;
    };

    function update() {
      const max = track.scrollWidth - track.clientWidth;
      if (track.clientWidth === 0) return;
      if (thumb) {
        const w = Math.max((track.clientWidth / track.scrollWidth) * 100, 8);
        thumb.style.width = w + '%';
        thumb.style.left = (max > 0 ? (track.scrollLeft / max) * (100 - w) : 0) + '%';
      }
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max - 2;
    }

    if (prev) prev.addEventListener('click', () => track.scrollBy({ left: -stepSize(), behavior: 'smooth' }));
    if (next) next.addEventListener('click', () => track.scrollBy({ left: stepSize(), behavior: 'smooth' }));
    track.addEventListener('scroll', update, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(track);

    if (bar && bar.parentElement) {
      bar.parentElement.addEventListener('click', e => {
        if (!bar.contains(e.target) && e.target !== bar) return;
        const rect = bar.getBoundingClientRect();
        const pct = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
        track.scrollTo({ left: pct * (track.scrollWidth - track.clientWidth), behavior: 'smooth' });
      });
    }

    let down = false;
    let moved = false;
    let justDragged = false;
    let startX = 0;
    let startLeft = 0;

    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = track.scrollLeft;
    });
    window.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 4) {
        moved = true;
        track.classList.add('is-dragging');
      }
      if (moved) track.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      if (moved) {
        justDragged = true;
        setTimeout(() => {
          justDragged = false;
        }, 0);
        track.classList.remove('is-dragging');
        const size = stepSize();
        if (size > 0) {
          track.scrollTo({ left: Math.round(track.scrollLeft / size) * size, behavior: 'smooth' });
        }
      }
    });

    // Open lightbox on click / Enter / Space when slide belongs to a lightbox group
    if (lb && track.hasAttribute('data-lb-group')) {
      track.addEventListener('click', e => {
        if (justDragged) return;
        const slide = e.target.closest('.slide');
        if (slide) lbOpen(slide);
      });
      track.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const slide = e.target.closest('.slide');
        if (slide) {
          e.preventDefault();
          lbOpen(slide);
        }
      });
    }

    update();
  });

  /* ===== 7. Back To Top (smooth scroll) ===== */
  document.querySelectorAll('.next-top').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  /* ===== 8. Global Scroll Reveal (all project pages) ===== */
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealTargets = document.querySelectorAll(
      '.project-wrap .panel, .project-wrap .out-stat, .project-wrap .next-project, .project-wrap [data-reveal], .about-wrap [data-reveal]'
    );
    if (revealTargets.length) {
      const revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });

      revealTargets.forEach(el => {
        el.classList.add('reveal');
        revealObserver.observe(el);
      });
    }
  }
})();