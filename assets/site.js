(() => {
  const d = document, body = d.body;
  const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const on = (el, ev, fn, o) => el && el.addEventListener(ev, fn, o);
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const float = () => body.classList.toggle('is-float', scrollY > 8);
  on(window, 'scroll', float, { passive: true });
  float();
  // its links make way for its two buttons further down the page (site.css: is-past-cta). On the home page hoy.js
  // says when: once the hello's own button has gone. On the others, once the page's title has gone under the bar
  const title = !$('.film') && $('.get') && $('main h1');
  if (title) {
    const past = () => body.classList.toggle('is-past-cta', title.getBoundingClientRect().bottom < 64);
    on(window, 'scroll', past, { passive: true });
    on(window, 'resize', past, { passive: true });
    past();
  }

  /* the home page's sections arrive the way the hello does, once each: the words rise */
  // checked on scroll (one look per frame), not with an observer, so nothing can ever stay hidden
  if (!still.matches) {
    const waiting = $$('main .block');
    waiting.forEach(b => b.classList.add('will-rise'));
    let raf = 0;
    const look = () => {
      raf = 0;
      for (let i = waiting.length - 1; i >= 0; i--) {
        if (waiting[i].getBoundingClientRect().top < innerHeight * .9) { waiting[i].classList.add('is-seen'); waiting.splice(i, 1); }
      }
      if (!waiting.length) removeEventListener('scroll', soon);
    };
    const soon = () => { raf = raf || requestAnimationFrame(look); };
    on(window, 'scroll', soon, { passive: true });
    on(window, 'resize', soon, { passive: true });
    look();
  }
})();
