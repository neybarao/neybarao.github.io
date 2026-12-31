/* =========================================================
   Ney Barão, Portfolio · v2
   Language, reveal-on-scroll, kinetic hero, hero slideshow,
   chromatic glitch headings and theme toggle. No dependencies.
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

  /* ---- Theme: follows the system until the visitor picks one */
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const currentTheme = () =>
    html.getAttribute("data-theme") || (darkQuery.matches ? "dark" : "light");
  const labelTheme = () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    const text = lang === "pt"
      ? (next === "dark" ? "Mudar para tema escuro" : "Mudar para tema claro")
      : (next === "dark" ? "Switch to dark theme" : "Switch to light theme");
    document.querySelectorAll("[data-theme-toggle]").forEach((b) => {
      b.setAttribute("aria-label", text);
      b.setAttribute("title", text);
    });
  };
  document.querySelectorAll("[data-theme-toggle]").forEach((b) => {
    b.addEventListener("click", () => {
      const next = currentTheme() === "dark" ? "light" : "dark";
      html.setAttribute("data-theme", next);
      try { localStorage.setItem("nb-theme", next); } catch (e) { /* private mode */ }
      labelTheme();
    });
  });
  if (darkQuery.addEventListener) darkQuery.addEventListener("change", labelTheme);
  labelTheme();

  /* ---- Fixed header: solid after the first screen -------- */
  const nav = document.querySelector(".nav");
  if (nav) {
    const first = document.querySelector(".hero, .case-hero");
    const limit = () => (first ? first.offsetHeight - 80 : 40);
    const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > limit());
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
  }

  /* ---- Reveal on scroll ---------------------------------- */
  const revealTargets = document.querySelectorAll(
    "#work .work-card, .lab-home .work-card, .case-more .work-card, .work-index .work-card, .exp-row, .approach__card, .lab-item, .case-figure, .case-split, .case-metrics"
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
      let word = null; // keeps each word's letters together, so lines only break at spaces
      [...node.textContent].forEach((ch) => {
        if (ch.trim() === "") { word = null; frag.appendChild(document.createTextNode(ch)); return; }
        if (!word) { word = document.createElement("span"); word.style.whiteSpace = "nowrap"; frag.appendChild(word); }
        const s = document.createElement("span");
        s.className = "hero-letter";
        s.setAttribute("aria-hidden", "true");
        s.textContent = ch;
        word.appendChild(s);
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
    const veil = media.querySelector(".hero__veil");
    const slides = [];

    document.querySelectorAll("#work .work-card").forEach((card) => {
      const src = card.querySelector(".work-card__media img");
      const title = card.querySelector(".work-card__title");
      if (!src) return;
      const img = document.createElement("img");
      if (src.hasAttribute("data-lqip")) {
        img.setAttribute("data-lqip", "");
        img.style.setProperty("--lqip", src.dataset.heroLqip || src.style.getPropertyValue("--lqip"));
      }
      img.alt = "";
      img.setAttribute("aria-hidden", "true");
      img.decoding = "async";
      if (slides.length) img.loading = "lazy";
      else img.fetchPriority = "high";
      img.src = src.dataset.heroSrc || src.getAttribute("src");
      if (src.dataset.heroPos) img.style.objectPosition = src.dataset.heroPos;
      media.insertBefore(img, veil);
      slides.push({ img, title: title ? title.textContent.trim() : "" });
    });

    if (slides.length) {
      const nav = document.createElement("div");
      nav.className = "hero__nav";
      nav.setAttribute("role", "group");
      nav.setAttribute("aria-label", lang === "pt" ? "Trocar case em destaque" : "Switch featured case");
      const showing = hero.querySelector(".hero__showing strong");
      let current = 0;
      let timer = null;

      const buttons = [];
      const dot = document.createElement("span");
      dot.className = "hero__nav-dot";
      dot.setAttribute("aria-hidden", "true");
      let settle = null;

      // Stretch the disc over the old and new number, then settle on the new one
      const place = (from, to, animate) => {
        const a = buttons[from];
        const b = buttons[to];
        clearTimeout(settle);
        if (!animate || reduced || from === to) {
          dot.style.transform = `translateX(${b.offsetLeft}px)`;
          dot.style.width = `${b.offsetWidth}px`;
          return;
        }
        const left = Math.min(a.offsetLeft, b.offsetLeft);
        const right = Math.max(a.offsetLeft + a.offsetWidth, b.offsetLeft + b.offsetWidth);
        dot.style.transform = `translateX(${left}px)`;
        dot.style.width = `${right - left}px`;
        settle = setTimeout(() => {
          dot.style.transform = `translateX(${b.offsetLeft}px)`;
          dot.style.width = `${b.offsetWidth}px`;
        }, 260);
      };

      const go = (i) => {
        const prev = current;
        slides[current].img.classList.remove("is-active");
        buttons[current].classList.remove("is-active");
        current = (i + slides.length) % slides.length;
        slides[current].img.classList.add("is-active");
        buttons[current].classList.add("is-active");
        place(prev, current, true);
        if (showing) {
          showing.textContent = slides[current].title;
          showing.classList.remove("is-changing");
          void showing.offsetWidth; // restart the animation
          showing.classList.add("is-changing");
        }
      };
      const restart = () => {
        if (reduced) return;
        clearInterval(timer);
        timer = setInterval(() => go(current + 1), 5200);
      };

      slides.forEach((sl, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = String(i + 1).padStart(2, "0");
        btn.setAttribute("aria-label", sl.title || String(i + 1));
        btn.addEventListener("click", () => { if (i !== current) go(i); restart(); });
        nav.appendChild(btn);
        buttons.push(btn);
      });
      nav.insertBefore(dot, nav.firstChild);
      const switcher = document.createElement("div");
      switcher.className = "hero__switch";
      const showingP = hero.querySelector(".hero__showing");
      if (showingP) switcher.appendChild(showingP);
      switcher.appendChild(nav);
      (hero.querySelector(".hero__foot") || hero).appendChild(switcher);

      slides[0].img.classList.add("is-active");
      buttons[0].classList.add("is-active");
      place(0, 0, false);
      window.addEventListener("resize", () => place(current, current, false));
      if (showing) showing.textContent = slides[0].title;
      if (slides.length > 1) restart();
    }
  }

  /* ---- Blurred placeholders: sharpen when the file arrives */
  const watchLqip = (img) => {
    if (img.dataset.lqipWatched) return;
    img.dataset.lqipWatched = "1";
    const done = (animate) => {
      img.classList.remove("is-loading");
      img.classList.add("is-loaded");
      if (animate) {
        img.classList.add("is-unblur");
        img.addEventListener("animationend", () => img.classList.remove("is-unblur"), { once: true });
      }
    };
    if (img.complete && img.naturalWidth) { done(false); return; }
    img.classList.add("is-loading");
    img.addEventListener("load", () => done(true), { once: true });
    img.addEventListener("error", () => done(false), { once: true });
  };
  document.querySelectorAll("img[data-lqip]").forEach(watchLqip);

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

  /* ---- Videos: play only when visible ------------------- */
  // Covers keep their image when motion or data should be saved, or if play() fails
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const vids = document.querySelectorAll("video[data-autoplay]");
  if (vids.length && !reduced && !saveData && "IntersectionObserver" in window) {
    const vio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) e.target.play().catch(() => {});
        else e.target.pause();
      });
    }, { threshold: 0.2 });
    // Start downloading a little before the cover scrolls into view
    const lio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.preload = "auto";
        lio.unobserve(e.target);
      });
    }, { rootMargin: "60% 0px" });
    vids.forEach((v) => {
      v.muted = true;
      v.addEventListener("playing", () => v.classList.add("is-playing"), { once: true });
      lio.observe(v);
      vio.observe(v);
    });
  }
})();
