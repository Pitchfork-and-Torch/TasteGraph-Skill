/* TasteGraph landing page: decorative motion only.
   The page is fully readable without this file. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Sections that start below the fold wait for scroll before they animate in.
  // Anything already on screen uses the CSS entrance animation, so nothing is
  // ever hidden if this script does not run.
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove("is-waiting");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

    document.querySelectorAll(".reveal").forEach(function (node) {
      if (node.getBoundingClientRect().top > window.innerHeight) {
        node.classList.add("is-waiting");
        io.observe(node);
      }
    });
  }

  // Background glow follows the pointer (mouse only, one update per frame).
  var aurora = document.getElementById("aurora");
  if (aurora && !reduce && finePointer) {
    var spotX = 0, spotY = 0, spotQueued = false;
    window.addEventListener("pointermove", function (e) {
      spotX = e.clientX;
      spotY = e.clientY;
      if (spotQueued) return;
      spotQueued = true;
      requestAnimationFrame(function () {
        spotQueued = false;
        aurora.style.setProperty("--spot-x", ((spotX / window.innerWidth) * 100).toFixed(2) + "%");
        aurora.style.setProperty("--spot-y", ((spotY / window.innerHeight) * 100).toFixed(2) + "%");
      });
    }, { passive: true });
  }

  // Soft highlight that tracks the pointer inside each card.
  if (finePointer) {
    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - r.left) + "px");
        card.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  // Constellation canvas
  var canvas = document.getElementById("stars");
  if (!canvas || reduce) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var MAX_DOTS = 140; // keeps the pair loop cheap on very large screens
  var LINK = 110;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var dots = [];
  var W = 0, H = 0;

  function seed() {
    var n = Math.min(MAX_DOTS, Math.floor((W * H) / 14000));
    dots = [];
    for (var i = 0; i < n; i++) {
      dots.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.4 + Math.random() * 1.4,
        vx: (Math.random() - 0.5) * 0.12,
        vy: (Math.random() - 0.5) * 0.12,
        a: 0.2 + Math.random() * 0.55
      });
    }
  }

  function resize() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    // Mobile browsers change the height as the address bar hides. Keep the
    // same stars in that case instead of scattering a new set.
    var reseed = w !== W || Math.abs(h - H) > 160 || !dots.length;
    W = w;
    H = h;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reseed) seed();
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < dots.length; i++) {
      var p = dots[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;
      ctx.beginPath();
      ctx.fillStyle = "rgba(232,201,138," + p.a + ")";
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // faint links
    ctx.lineWidth = 0.6;
    for (var a = 0; a < dots.length; a++) {
      for (var b = a + 1; b < dots.length; b++) {
        var dx = dots[a].x - dots[b].x;
        var dy = dots[a].y - dots[b].y;
        var d2 = dx * dx + dy * dy;
        if (d2 < LINK * LINK) {
          var alpha = 0.08 * (1 - Math.sqrt(d2) / LINK);
          ctx.strokeStyle = "rgba(212,168,90," + alpha + ")";
          ctx.beginPath();
          ctx.moveTo(dots[a].x, dots[a].y);
          ctx.lineTo(dots[b].x, dots[b].y);
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(frame);
  }

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  }, { passive: true });

  resize();
  requestAnimationFrame(frame);
})();
