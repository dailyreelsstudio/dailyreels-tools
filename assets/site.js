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
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function apply() {
    if (reduced.matches) { v.removeAttribute("autoplay"); v.pause(); }
    else if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  }
  apply();
  if (reduced.addEventListener) reduced.addEventListener("change", apply);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (reduced.matches) return;
        if (en.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.15 }).observe(v);
  }
})();
