/* =========================================================
   Ney Barão, Portfolio · v2
   Language, reveal-on-scroll, kinetic hero, hero slideshow,
   chromatic glitch headings and cursor orb. No dependencies.
   All motion respects prefers-reduced-motion.
   ========================================================= */
(function () {
  "use strict";

  const html = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  html.classList.add("js");

  /* ---- Language (URL decides) ---------------------------- */
  const lang = html.getAttribute("data-lang") === "pt" ? "pt" : "en";
  html.setAttribute("lang", lang === "pt" ? "pt-BR" : "en");
  document.querySelectorAll("[data-lang-toggle]").forEach((b) => {
    b.textContent = lang === "pt" ? "EN" : "PT";
  });

  /* ---- Reveal on scroll ---------------------------------- */
  const revealTargets = document.querySelectorAll(
    "#work .work-card, .lab-home .work-card, .case-more .work-card, .exp-row, .approach__card, .lab-item, .case-figure, .case-split, .case-metrics"
  );
  revealTargets.forEach((el) => el.classList.add("reveal"));

  if (!reduced && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---- Kinetic hero title (letters repel the cursor) ----- */
  function splitLetters(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      [...node.textContent].forEach((ch) => {
        if (ch.trim() === "") { frag.appendChild(document.createTextNode(ch)); return; }
        const s = document.createElement("span");
        s.className = "hero-letter";
        s.setAttribute("aria-hidden", "true");
        s.textContent = ch;
        frag.appendChild(s);
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  const heroName = document.querySelector(".hero__name, .case-hero__title");
  if (heroName && !reduced) {
    if (!heroName.hasAttribute("aria-label")) heroName.setAttribute("aria-label", heroName.textContent.trim());
    splitLetters(heroName);
    const letters = [...heroName.querySelectorAll(".hero-letter")];
    if (finePointer) {
      heroName.addEventListener("pointermove", (e) => {
        letters.forEach((l) => {
          const r = l.getBoundingClientRect();
          const dx = r.left + r.width / 2 - e.clientX;
          const dy = r.top + r.height / 2 - e.clientY;
          const d = Math.hypot(dx, dy);
          const f = Math.max(0, 1 - d / 260);
          l.style.transform = f ? `translate(${(dx / (d || 1)) * f * 18}px, ${(dy / (d || 1)) * f * 22}px)` : "";
        });
      });
      heroName.addEventListener("pointerleave", () => letters.forEach((l) => (l.style.transform = "")));
    }
  }

  /* ---- Hero slideshow built from the case covers --------- */
  const hero = document.querySelector(".hero[data-hero]");
  if (hero) {
    const media = hero.querySelector(".hero__media");
    const first = media.querySelector("img");
    const cards = [...document.querySelectorAll("#work .work-card")];
    const slides = [{ img: first, title: hero.getAttribute("data-hero-title") || "" }];

    cards.forEach((card) => {
      const src = card.querySelector(".work-card__media img");
      const title = card.querySelector(".work-card__title");
      if (!src) return;
      const img = document.createElement("img");
      img.alt = "";
      img.setAttribute("aria-hidden", "true");
      img.decoding = "async";
      img.loading = "lazy";
      img.src = src.currentSrc || src.src;
      media.insertBefore(img, media.querySelector(".hero__veil"));
      slides.push({ img, title: title ? title.textContent.trim() : "" });
    });

    const nav = document.createElement("div");
    nav.className = "hero__nav";
    nav.setAttribute("role", "group");
    nav.setAttribute("aria-label", lang === "pt" ? "Trocar imagem" : "Switch image");
    const showing = hero.querySelector(".hero__showing strong");
    let current = 0;
    let timer = null;

    function go(i) {
      slides[current].img.classList.remove("is-active");
      nav.children[current].classList.remove("is-active");
      current = (i + slides.length) % slides.length;
      slides[current].img.classList.add("is-active");
      nav.children[current].classList.add("is-active");
      if (showing) showing.textContent = slides[current].title;
    }

    slides.forEach((s, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = String(i + 1).padStart(2, "0");
      b.setAttribute("aria-label", s.title || String(i + 1));
      b.addEventListener("click", () => { go(i); restart(); });
      nav.appendChild(b);
    });
    hero.appendChild(nav);

    function restart() {
      if (reduced) return;
      clearInterval(timer);
      timer = setInterval(() => go(current + 1), 5200);
    }

    first.classList.add("is-active");
    nav.children[0].classList.add("is-active");
    if (showing) showing.textContent = slides[0].title;
    if (slides.length > 1) restart();
  }

  /* ---- Chromatic glitch headings ------------------------- */
  const glitchTargets = document.querySelectorAll(
    ".section__title, .footer__headline, .case-intro__lead, .case-metrics__lead"
  );
  if (!reduced && "IntersectionObserver" in window) {
    glitchTargets.forEach((el) => {
      const wrap = document.createElement("span");
      wrap.className = "chromatic is-ready";
      const content = document.createElement("span");
      content.className = "chromatic__content";
      while (el.firstChild) content.appendChild(el.firstChild);
      ["warm", "cool"].forEach((k) => {
        const layer = document.createElement("span");
        layer.className = "chromatic__layer chromatic__layer--" + k;
        layer.setAttribute("aria-hidden", "true");
        layer.textContent = content.textContent;
        wrap.appendChild(layer);
      });
      wrap.appendChild(content);
      el.appendChild(wrap);
    });

    const gio = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const w = e.target;
          w.classList.add("is-glitching");
          setTimeout(() => { w.classList.remove("is-glitching"); w.classList.add("is-formed"); }, 780);
          gio.unobserve(w);
        });
      },
      { threshold: 0.35 }
    );
    document.querySelectorAll(".chromatic").forEach((w) => gio.observe(w));
  }

  /* ---- Cursor orb over case links ------------------------ */
  const orbTargets = document.querySelectorAll("#work .work-card__link, .lab-home .work-card__link, .case-more .work-card__link");
  if (finePointer && !reduced && orbTargets.length) {
    html.classList.add("has-orb");
    const orb = document.createElement("div");
    orb.className = "cursor-orb";
    orb.setAttribute("aria-hidden", "true");
    orb.textContent = lang === "pt" ? "Ver" : "View";
    document.body.appendChild(orb);
    let x = 0, y = 0, ox = 0, oy = 0, raf = null;
    function loop() {
      ox += (x - ox) * 0.22;
      oy += (y - oy) * 0.22;
      orb.style.transform = `translate(${ox}px, ${oy}px)`;
      raf = requestAnimationFrame(loop);
    }
    window.addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; if (!raf) loop(); }, { passive: true });
    orbTargets.forEach((t) => {
      t.addEventListener("pointerenter", () => orb.classList.add("is-active"));
      t.addEventListener("pointerleave", () => orb.classList.remove("is-active"));
    });
  }

  /* ---- Videos: play only when visible ------------------- */
  const vids = document.querySelectorAll("video[data-autoplay]");
  if (vids.length && "IntersectionObserver" in window) {
    const vio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && !reduced) e.target.play().catch(() => {});
        else e.target.pause();
      });
    }, { threshold: 0.2 });
    vids.forEach((v) => vio.observe(v));
  }
})();
