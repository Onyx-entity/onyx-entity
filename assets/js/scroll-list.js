(function () {
  const SCROLL_DURATION = 400;
  const WHEEL_FACTOR = 0.7;

  function setupScrollList(root) {
    const track = root.querySelector('[data-scroll-track]');
    const prevBtn = root.querySelector('[data-scroll-prev]');
    const nextBtn = root.querySelector('[data-scroll-next]');
    const rail = root.querySelector('[data-scroll-rail]');
    const thumb = rail ? rail.querySelector('[data-scroll-thumb]') : null;

    if (!track) return;

    let animFrame = null;
    let scrollTarget = 0;
    let dragging = false;

    function scrollStep() {
      return track.clientHeight * 0.4;
    }

    function maxScrollTop() {
      return track.scrollHeight - track.clientHeight;
    }

    function currentBase() {
      return animFrame ? scrollTarget : track.scrollTop;
    }

    function stopAnimation() {
      cancelAnimationFrame(animFrame);
      animFrame = null;
      track.style.scrollBehavior = '';
    }

    function animateTo(target, duration = SCROLL_DURATION) {
      cancelAnimationFrame(animFrame);
      scrollTarget = Math.min(Math.max(target, 0), maxScrollTop());
      const start = track.scrollTop;
      const change = scrollTarget - start;
      const startTime = performance.now();
      track.style.scrollBehavior = 'auto';

      function step(now) {
        const t = Math.min((now - startTime) / duration, 1);
        const eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
        track.scrollTop = Math.round(start + change * eased);
        if (t < 1) {
          animFrame = requestAnimationFrame(step);
        } else {
          animFrame = null;
          track.style.scrollBehavior = '';
        }
      }
      animFrame = requestAnimationFrame(step);
    }

    function updateButtons() {
      if (prevBtn) prevBtn.disabled = track.scrollTop <= 1;
      if (nextBtn) nextBtn.disabled = track.scrollTop >= maxScrollTop() - 1;
    }

    function updateThumb() {
      if (!rail || !thumb) return;
      const trackHeight = track.clientHeight;
      const contentHeight = track.scrollHeight;
      const railHeight = rail.clientHeight - 4;
      const minThumb = 24;

      if (contentHeight <= trackHeight) {
        thumb.style.display = 'none';
        return;
      }
      thumb.style.display = 'block';

      const thumbHeight = Math.max(minThumb, (trackHeight / contentHeight) * railHeight);
      const maxScroll = contentHeight - trackHeight;
      const maxThumbTop = railHeight - thumbHeight;
      const thumbTop = (track.scrollTop / maxScroll) * maxThumbTop;

      thumb.style.height = thumbHeight + 'px';
      thumb.style.transform = `translateY(${thumbTop}px)`;
    }

    function scrollToRailPosition(clientY) {
      const rect = rail.getBoundingClientRect();
      const ratio = Math.min(Math.max((clientY - rect.top) / rect.height, 0), 1);
      track.scrollTop = ratio * maxScrollTop();
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        animateTo(currentBase() - scrollStep());
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        animateTo(currentBase() + scrollStep());
      });
    }

    track.addEventListener('wheel', (e) => {
      e.preventDefault();
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 16;
      else if (e.deltaMode === 2) delta *= track.clientHeight;
      animateTo(currentBase() + delta * WHEEL_FACTOR);
    }, { passive: false });

    track.addEventListener('keydown', (e) => {
      const page = scrollStep();
      const keyOffsets = {
        ArrowDown: 60,
        ArrowUp: -60,
        PageDown: page,
        PageUp: -page,
        ' ': page
      };
      if (!(e.key in keyOffsets)) return;
      e.preventDefault();
      animateTo(currentBase() + keyOffsets[e.key]);
    });

    if (rail) {
      rail.addEventListener('pointerdown', (e) => {
        stopAnimation();
        dragging = true;
        rail.setPointerCapture(e.pointerId);
        scrollToRailPosition(e.clientY);
      });
      rail.addEventListener('pointermove', (e) => {
        if (dragging) scrollToRailPosition(e.clientY);
      });
      rail.addEventListener('pointerup', () => { dragging = false; });
    }

    track.addEventListener('scroll', () => {
      updateButtons();
      updateThumb();
    }, { passive: true });

    window.addEventListener('resize', () => {
      updateButtons();
      updateThumb();
    });

    updateButtons();
    updateThumb();
  }

  document.querySelectorAll('[data-scroll-root]').forEach(setupScrollList);
})();