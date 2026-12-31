/* Motion, after america.gov, kept to a few moments: the hero sharpens in on load, the
   statement's words sharpen in when it is seen (home.js), the ID card, passport and rings
   settle with scroll (CSS), and scenes like the privacy card start when they come into view
   (this file). Content is never hidden waiting for a scroll animation. The page head sets
   html.motion only when the person hasn't asked for reduced motion. */
(function () {
  "use strict";

  if (!document.documentElement.classList.contains("motion") || !("IntersectionObserver" in window)) return;

  // Scenes that start once they're on screen: they get .in-view, and nothing is hidden before.
  const SCENES = [".media-night"];
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in-view");
      seen.unobserve(e.target);
    }
  }, { threshold: 0.35 });

  function start() {
    for (const sel of SCENES) document.querySelectorAll(sel).forEach((el) => seen.observe(el));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
