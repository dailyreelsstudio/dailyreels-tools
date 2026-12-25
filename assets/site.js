/* Reveal-on-scroll (respecting prefers-reduced-motion via CSS). */
(function () {
  var els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || !els.length) {
    els.forEach(function (e) { e.classList.add("in"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.12 });
  els.forEach(function (e) { io.observe(e); });
})();

/* Hero title video: respect reduced motion, pause off-screen (saves battery/data). */
(function () {
  var v = document.querySelector(".hero-video video");
  if (!v) return;
  /* Do not decode the hero video while the opening zoom is running:
     competing video work made the zoom stutter once. */
  var splashUntil = document.documentElement.getAttribute("data-splash") === "1"
    ? Date.now() + 3400 : 0;
  if (splashUntil) { v.removeAttribute("autoplay"); v.pause(); }
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function apply() {
    if (Date.now() < splashUntil) { v.pause(); return; }
    if (reduced.matches) { v.removeAttribute("autoplay"); v.pause(); }
    else if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  }
  apply();
  if (splashUntil) setTimeout(apply, 3450);
  if (reduced.addEventListener) reduced.addEventListener("change", apply);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (reduced.matches || Date.now() < splashUntil) return;
        if (en.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.15 }).observe(v);
  }
})();
