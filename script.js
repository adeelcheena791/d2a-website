/* D2A — Data to Actions | script.js — all behaviour: page routing, canvas dot-particle animations, counters, marquee and the contact form. */
(function(){
        "use strict";
        var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var finePointer = window.matchMedia("(pointer: fine)").matches;

        /* ================= ROUTER: 5 separate pages ================= */
        var PAGES = ["home","services","about","projects","contact"];
        var currentPage = "home";
        function parseRoute(){
          var h = (location.hash || "").replace(/^#\/?/, "").split("?")[0].trim().toLowerCase();
          if (PAGES.indexOf(h) > -1) return h;
          /* legacy single-page anchors land on Home */
          return "home";
        }
        function showPage(name, pushScroll){
          currentPage = name;
          PAGES.forEach(function(p){
            var el = document.getElementById("page-" + p);
            if (el) el.classList.toggle("active", p === name);
          });
          document.querySelectorAll("[data-route]").forEach(function(a){
            a.classList.toggle("active", a.getAttribute("data-route") === name && (a.closest("nav.links") || a.closest(".mobile-menu")));
          });
          document.body.classList.toggle("on-home", name === "home");
          var pillEl = document.getElementById("pillCta");
          if (pillEl) pillEl.style.display = (name === "contact") ? "none" : "";
          var pageEl = document.getElementById("page-" + name);
          if (pageEl) document.title = pageEl.getAttribute("data-title") || "D2A — Data to Actions";
          if (pushScroll !== false) window.scrollTo(0, 0);
          updateNavTheme();
          updatePill();
          refreshReveals();
          if (name === "home") { startHeroCanvas(); startCubeCanvas(); }
          onScrollFx();
        }
        window.addEventListener("hashchange", function(){ showPage(parseRoute()); });
        document.querySelectorAll("[data-route]").forEach(function(a){
          a.addEventListener("click", function(){
            var menu = document.getElementById("mobileMenu");
            menu.classList.remove("open");
            document.getElementById("burger").setAttribute("aria-expanded","false");
          });
        });

        /* ================= NAV ================= */
        var nav = document.getElementById("topnav");
        function updateNavTheme(){
          /* light pages start on paper at the hero of services/about? heroes are dark, so keep dark theme; scrolled handles the rest */
          nav.classList.remove("on-light");
        }
        function onScrollFx(){
          nav.classList.toggle("scrolled", window.scrollY > 24);
          updatePill();
          updateScrollHeadings();
          updateRail();
          checkRailFly();
        }
        window.addEventListener("scroll", onScrollFx, {passive:true});

        var burger = document.getElementById("burger");
        var menu = document.getElementById("mobileMenu");
        burger.addEventListener("click", function(){
          var open = menu.classList.toggle("open");
          burger.setAttribute("aria-expanded", open ? "true" : "false");
        });

        /* ================= FLOATING PILL CTA ================= */
        var pill = document.getElementById("pillCta");
        function updatePill(){
          var past = window.scrollY > window.innerHeight * 0.75;
          pill.classList.toggle("show", past && currentPage !== "contact");
        }

        /* ================= CUSTOM CURSOR (dot + ring, native stays) ================= */
        if (finePointer && !reduced) {
          var dot = document.getElementById("cursorDot");
          var ring = document.getElementById("cursorRing");
          var mx = -100, my = -100, rx = -100, ry = -100, shown = false;
          var interactiveSel = "a, button, select, input, textarea, .offer, .proj, .faq-q, .rail-item, [role='button']";
          document.addEventListener("mousemove", function(e){
            mx = e.clientX; my = e.clientY;
            if (!shown) { shown = true; rx = mx; ry = my; document.body.classList.add("cursor-on"); }
            dot.style.left = mx + "px"; dot.style.top = my + "px";
            var t = e.target;
            var hit = t && t.closest ? t.closest(interactiveSel) : null;
            if (hit) {
              ring.classList.add("hovering");
              var onOrange = hit.closest(".btn-accent, .filter-btn.active") || (hit.classList && (hit.classList.contains("btn-accent")));
              ring.classList.toggle("on-orange", !!onOrange);
            } else {
              ring.classList.remove("hovering");
              ring.classList.remove("on-orange");
            }
          }, {passive:true});
          document.addEventListener("mouseleave", function(){ document.body.classList.remove("cursor-on"); shown = false; });
          (function ringLoop(){
            rx += (mx - rx) * 0.35; ry += (my - ry) * 0.35;
            ring.style.left = rx + "px"; ring.style.top = ry + "px";
            requestAnimationFrame(ringLoop);
          })();
        }

        /* ================= SCROLL REVEAL ================= */
        var io = null;
        function refreshReveals(){
          var els = document.querySelectorAll(".page.active .rv:not(.in)");
          if (reduced || !("IntersectionObserver" in window)) {
            document.querySelectorAll(".rv").forEach(function(el){ el.classList.add("in"); });
            return;
          }
          if (!io) {
            io = new IntersectionObserver(function(entries){
              entries.forEach(function(e){
                if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
              });
            }, {threshold: .1, rootMargin: "0px 0px -6% 0px"});
          }
          els.forEach(function(el){ io.observe(el); });
        }

        /* ================= COUNTERS ================= */
        function animateCount(el){
          var target = parseInt(el.getAttribute("data-target"), 10) || 0;
          if (reduced || el.getAttribute("data-done")) { el.textContent = target; return; }
          el.setAttribute("data-done","1");
          el.textContent = "0";
          var start = null, dur = 1400;
          function tick(ts){
            if (!start) start = ts;
            var p = Math.min((ts - start) / dur, 1);
            el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        }
        if ("IntersectionObserver" in window) {
          var cio = new IntersectionObserver(function(entries){
            entries.forEach(function(e){ if (e.isIntersecting) { animateCount(e.target); cio.unobserve(e.target); } });
          }, {threshold: .5});
          document.querySelectorAll(".count").forEach(function(c){ cio.observe(c); });
        }

        /* ================= SCROLL-LINKED HEADINGS ================= */
        function mix(c1, c2, p){
          return [0,1,2].map(function(i){ return Math.round(c1[i] + (c2[i] - c1[i]) * p); });
        }
        function updateScrollHeadings(){
          if (reduced) return;
          var vh = window.innerHeight;
          document.querySelectorAll(".page.active .sh").forEach(function(h){
            var r = h.getBoundingClientRect();
            if (r.bottom < 0 || r.top > vh) return;
            var p = Math.min(1, Math.max(0, (vh * 0.88 - r.top) / (vh * 0.5)));
            var onDark = !!h.closest(".dark, .page-hero");
            var from = [143,148,189], to = onDark ? [245,245,250] : [18,20,46];
            var c = mix(from, to, p);
            h.style.color = "rgb(" + c.join(",") + ")";
            var fin = h.querySelector(".sh-final");
            if (fin) {
              var fp = Math.min(1, Math.max(0, (p - 0.5) / 0.5));
              var fc = mix(from, [255,92,57], fp);
              fin.style.color = fp > 0 ? "rgb(" + fc.join(",") + ")" : "";
              if (fp === 0) fin.style.color = "rgb(" + c.join(",") + ")";
            }
          });
        }

        /* ================= MARQUEE PAUSE ================= */
        var mqBtn = document.getElementById("marqueePause");
        var mqTrack = document.getElementById("marqueeTrack");
        if (mqBtn && mqTrack) {
          mqBtn.addEventListener("click", function(){
            var paused = mqTrack.classList.toggle("paused");
            mqBtn.textContent = paused ? "Play" : "Pause";
            mqBtn.setAttribute("aria-pressed", paused ? "true" : "false");
          });
        }

        /* ================= SECTION RAIL (Home) ================= */
        var railItems = document.querySelectorAll(".rail-item");
        railItems.forEach(function(item){
          item.addEventListener("click", function(){
            var target = document.getElementById(item.getAttribute("data-target"));
            if (target) target.scrollIntoView({behavior: reduced ? "auto" : "smooth"});
          });
        });
        function updateRail(){
          if (currentPage !== "home") return;
          var secs = document.querySelectorAll(".page.active .rail-sec");
          var current = null;
          secs.forEach(function(s){
            var r = s.getBoundingClientRect();
            if (r.top <= window.innerHeight * 0.45) current = s.id;
          });
          railItems.forEach(function(item){
            item.classList.toggle("active", item.getAttribute("data-target") === current);
          });
        }

        /* ================= PROJECT FILTER ================= */
        var btns = document.querySelectorAll(".filter-btn");
        var cards = document.querySelectorAll(".proj");
        btns.forEach(function(btn){
          btn.addEventListener("click", function(){
            btns.forEach(function(b){ b.classList.remove("active"); });
            btn.classList.add("active");
            var f = btn.getAttribute("data-filter");
            cards.forEach(function(card){
              var show = f === "all" || card.getAttribute("data-cat") === f;
              card.classList.toggle("hide", !show);
              if (show) card.classList.add("in");
            });
          });
        });

        /* ================= FAQ ================= */
        document.querySelectorAll(".faq-item").forEach(function(item){
          var q = item.querySelector(".faq-q");
          q.addEventListener("click", function(){
            var open = item.classList.toggle("open");
            q.setAttribute("aria-expanded", open ? "true" : "false");
          });
        });

        /* ================= CONTACT: 3-STEP WIZARD ================= */
        var wizStep = 1;
        function setStep(n){
          wizStep = n;
          document.querySelectorAll(".wiz-panel").forEach(function(p){
            p.classList.toggle("now", parseInt(p.getAttribute("data-panel"),10) === n);
          });
          document.querySelectorAll(".wiz-step").forEach(function(s){
            var v = parseInt(s.getAttribute("data-wstep"),10);
            s.classList.toggle("now", v === n);
            s.classList.toggle("done", v < n);
          });
          if (n === 3) buildSummary();
          var wiz = document.querySelector(".wizard");
          if (wiz) wiz.scrollIntoView({behavior: reduced ? "auto" : "smooth", block: "center"});
        }
        function buildSummary(){
          var g = function(id){ var el = document.getElementById(id); return el ? el.value.trim() : ""; };
          var lines = [];
          if (g("f-challenge")) lines.push("Challenge: " + g("f-challenge"));
          if (g("f-industry")) lines.push("Industry: " + g("f-industry"));
          if (g("f-region")) lines.push("Region: " + g("f-region"));
          if (g("f-timeline")) lines.push("Timeline: " + g("f-timeline"));
          if (g("f-name")) lines.push("From: " + g("f-name") + (g("f-company") ? " (" + g("f-company") + ")" : ""));
          if (g("f-email")) lines.push("Email: " + g("f-email"));
          document.getElementById("wizSummary").textContent = lines.length ? lines.join("\n") : "—";
        }
        function markErr(id, bad){
          var el = document.getElementById(id);
          if (el) { el.classList.toggle("err", bad); if (bad) el.focus(); }
          return !bad;
        }
        var to2 = document.getElementById("toStep2");
        if (to2) to2.addEventListener("click", function(){
          if (markErr("f-challenge", !document.getElementById("f-challenge").value)) setStep(2);
        });
        var to3 = document.getElementById("toStep3");
        if (to3) to3.addEventListener("click", function(){
          var okName = markErr("f-name", !document.getElementById("f-name").value.trim());
          var email = document.getElementById("f-email").value.trim();
          var okEmail = markErr("f-email", !email || email.indexOf("@") < 1);
          if (okName && okEmail) setStep(3);
        });
        document.querySelectorAll("[data-back]").forEach(function(b){
          b.addEventListener("click", function(){ setStep(parseInt(b.getAttribute("data-back"),10)); });
        });
        var form = document.getElementById("contactForm");
        if (form) form.addEventListener("submit", function(ev){
          ev.preventDefault();
          var g = function(id){ return document.getElementById(id).value.trim(); };
          if (!markErr("f-msg", !g("f-msg"))) return;
          var lines = [
            "Name: " + g("f-name"),
            "Email: " + g("f-email"),
            g("f-company") ? "Company: " + g("f-company") : null,
            "Challenge: " + g("f-challenge"),
            g("f-industry") ? "Industry: " + g("f-industry") : null,
            g("f-region") ? "Region: " + g("f-region") : null,
            g("f-timeline") ? "Timeline: " + g("f-timeline") : null,
            "",
            g("f-msg")
          ].filter(function(x){ return x !== null; });
          window.location.href = "mailto:info@d2a.pro"
            + "?subject=" + encodeURIComponent("Project enquiry — " + g("f-challenge"))
            + "&body=" + encodeURIComponent(lines.join("\n"));
          document.getElementById("formOk").classList.add("show");
        });

        /* ================= PARTICLE FIELD: dotted "A" hero + dotted cube ================= */
        function distToSeg(px, py, x1, y1, x2, y2){
          var dx = x2 - x1, dy = y2 - y1;
          var len2 = dx * dx + dy * dy || 1;
          var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
          var cx = x1 + t * dx, cy = y1 + t * dy;
          var ddx = px - cx, ddy = py - cy;
          return Math.sqrt(ddx * ddx + ddy * ddy);
        }

        var heroStarted = false;
        function startHeroCanvas(){
          var canvas = document.getElementById("dotsA");
          if (!canvas || heroStarted) { if (canvas) resizeHero(); return; }
          heroStarted = true;
          var ctx = canvas.getContext("2d");
          var W = 0, H = 0, dots = [], startTime = performance.now();
          var mouse = {x: -9999, y: -9999};
          window.__heroResize = function(){
            var r = canvas.parentElement.getBoundingClientRect();
            W = canvas.width = Math.floor(r.width);
            H = canvas.height = Math.floor(r.height);
            buildDots();
          };
          function resizeHero(){ if (window.__heroResize) window.__heroResize(); }
          function buildDots(){
            dots = [];
            var mobile = W <= 860;
            var GAP = mobile ? 15 : 12;
            /* letter A (lambda, no crossbar, splayed feet) on the right — sits fully inside the top of the hero, clear of the stats / boxes below */
            var apexX, apexY, leftX, rightX, baseY, thick;
            if (mobile) {
              /* PHONE: scale the A DOWN hard and keep it FULLY inside the hero with margin:
                 base stays ABOVE the headline top, right leg + thickness + glow end inside the right edge */
              thick = Math.max(15, Math.min(28, W * 0.052));
              var padTop = W <= 560 ? 132 : 172;         /* .hero padding-top at this width */
              var headTop = padTop + 46;                 /* kicker line + h1 margin-top */
              apexY = 84;
              var aH = Math.min(H * 0.25, W * 0.44, headTop - apexY - 10);
              aH = Math.max(52, aH);
              baseY = apexY + aH;
              rightX = W - 16 - thick - 8;               /* dot extent + glow halo stay on-canvas */
              leftX = rightX - aH * 1.18;
              apexX = (leftX + rightX) / 2 + aH * 0.06;
            } else {
              apexX = W * 0.79; apexY = H * 0.05;
              leftX = W * 0.63; rightX = W * 0.95; baseY = H * 0.44;
              thick = Math.max(30, Math.min(60, W * 0.042));
            }
            /* remember the A's centre as fractions so the fly-to-rail dots launch from the real A */
            window.__aGeom = {fx: apexX / Math.max(1, W), fy: ((apexY + baseY) / 2) / Math.max(1, H)};
            for (var x = GAP / 2; x < W; x += GAP) {
              for (var y = GAP / 2; y < H; y += GAP) {
                var dL = distToSeg(x, y, apexX, apexY, leftX, baseY);
                var dR = distToSeg(x, y, apexX, apexY, rightX, baseY);
                var d = Math.min(dL, dR);
                var inA = d < thick;
                dots.push({
                  x: x, y: y, ox: 0, oy: 0,
                  inA: inA,
                  edge: inA ? 1 - (d / thick) : 0,
                  normY: (baseY - y) / Math.max(1, (baseY - apexY)),
                  rnd: Math.random()
                });
              }
            }
          }
          resizeHero();
          window.addEventListener("resize", resizeHero);
          var hero = canvas.parentElement;
          hero.addEventListener("mousemove", function(e){
            var r = canvas.getBoundingClientRect();
            mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
          }, {passive:true});
          hero.addEventListener("mouseleave", function(){ mouse.x = -9999; mouse.y = -9999; });

          var REPEL = 110;
          function draw(now){
            if (currentPage === "home") {
              ctx.clearRect(0, 0, W, H);
              var elapsed = reduced ? 99999 : (now - startTime);
              var prog = Math.min(1, elapsed / 4000);
              for (var i = 0; i < dots.length; i++) {
                var d = dots[i];
                /* mouse repulsion: push radially away, spring back */
                var dx = (d.x + d.ox) - mouse.x, dy = (d.y + d.oy) - mouse.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                var tx = 0, ty = 0;
                if (dist < REPEL && dist > 0.01) {
                  var f = (1 - dist / REPEL) * 40;
                  tx = (dx / dist) * f; ty = (dy / dist) * f;
                }
                d.ox += (tx - d.ox) * 0.14;
                d.oy += (ty - d.oy) * 0.14;
                var px = d.x + d.ox, py = d.y + d.oy;
                if (d.inA) {
                  /* formation: bottom-up over ~4s; apex sparse/faint first */
                  var delay = Math.max(0, Math.min(1, d.normY)) * 0.72;
                  var local = Math.min(1, Math.max(0, (prog - delay) / 0.28));
                  if (local <= 0) continue;
                  if (d.rnd > 0.25 + local * 0.75 && d.normY > 0.45) continue;
                  /* BOLD + BRIGHT: big full-white dots with a soft glow halo — the A is the brightest element in the hero */
                  var rad = (1.3 + d.edge * 3.4) * (0.4 + local * 0.6);
                  var alpha = (0.45 + d.edge * 0.55) * local;
                  ctx.beginPath();
                  ctx.arc(px, py, rad * 2.4, 0, Math.PI * 2);
                  ctx.fillStyle = "rgba(255,255,255," + (alpha * 0.16).toFixed(3) + ")";
                  ctx.fill();
                  ctx.beginPath();
                  ctx.arc(px, py, rad, 0, Math.PI * 2);
                  ctx.fillStyle = "rgba(255,255,255," + alpha.toFixed(3) + ")";
                  ctx.fill();
                } else {
                  /* background grid: bubble effect EVERYWHERE — dots near the pointer swell and brighten */
                  var nearB = dist < REPEL ? (1 - dist / REPEL) : 0;
                  ctx.beginPath();
                  ctx.arc(px, py, 1.1 + nearB * 2.4, 0, Math.PI * 2);
                  ctx.fillStyle = "rgba(190,195,235," + (0.14 + nearB * 0.5).toFixed(3) + ")";
                  ctx.fill();
                }
              }
            }
            requestAnimationFrame(draw);
          }
          requestAnimationFrame(draw);
          if (reduced) { /* single static frame is enough; loop still cheap but stop after one pass */ }
        }
        function resizeHero(){ if (window.__heroResize) window.__heroResize(); }

        var cubeStarted = false;
        function startCubeCanvas(){
          var canvas = document.getElementById("dotsCube");
          if (!canvas || cubeStarted || reduced) return;
          cubeStarted = true;
          var ctx = canvas.getContext("2d");
          var W = 0, H = 0, dots = [], startTime = performance.now();
          var mouse = {x: -9999, y: -9999};
          function build(){
            var r = canvas.parentElement.getBoundingClientRect();
            W = canvas.width = Math.floor(r.width * 0.46);
            H = canvas.height = Math.floor(r.height);
            canvas.width = W; canvas.height = H;
            dots = [];
            var GAP = 13;
            /* isometric cube outline, centred */
            var cx = W * 0.52, cy = H * 0.5, s = Math.min(W, H) * 0.30;
            var top = [cx, cy - s], rt = [cx + s * 0.88, cy - s * 0.5], rb = [cx + s * 0.88, cy + s * 0.5];
            var bot = [cx, cy + s], lb = [cx - s * 0.88, cy + s * 0.5], lt = [cx - s * 0.88, cy - s * 0.5];
            var ctr = [cx, cy];
            var segs = [[top,rt],[rt,rb],[rb,bot],[bot,lb],[lb,lt],[lt,top],[top,ctr],[rb,ctr],[lb,ctr]];
            for (var x = GAP / 2; x < W; x += GAP) {
              for (var y = GAP / 2; y < H; y += GAP) {
                var dmin = 1e9;
                for (var k = 0; k < segs.length; k++) {
                  var dd = distToSeg(x, y, segs[k][0][0], segs[k][0][1], segs[k][1][0], segs[k][1][1]);
                  if (dd < dmin) dmin = dd;
                }
                if (dmin < 17) dots.push({x: x, y: y, ox: 0, oy: 0, edge: 1 - dmin / 17, rnd: Math.random()});
              }
            }
          }
          build();
          window.addEventListener("resize", build);
          var host = canvas.parentElement;
          host.addEventListener("mousemove", function(e){
            var r = canvas.getBoundingClientRect();
            mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
          }, {passive:true});
          host.addEventListener("mouseleave", function(){ mouse.x = -9999; mouse.y = -9999; });
          (function draw(now){
            if (currentPage === "home" && W > 0) {
              ctx.clearRect(0, 0, W, H);
              var prog = Math.min(1, (now - startTime) / 2200);
              for (var i = 0; i < dots.length; i++) {
                var d = dots[i];
                var dx = (d.x + d.ox) - mouse.x, dy = (d.y + d.oy) - mouse.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                var tx = 0, ty = 0;
                if (dist < 110 && dist > 0.01) { var f = (1 - dist / 110) * 24; tx = (dx / dist) * f; ty = (dy / dist) * f; }
                d.ox += (tx - d.ox) * 0.14; d.oy += (ty - d.oy) * 0.14;
                if (d.rnd > prog * 1.15) continue;
                ctx.beginPath();
                ctx.arc(d.x + d.ox, d.y + d.oy, 0.7 + d.edge * 2.1, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(235,237,255," + (0.14 + d.edge * 0.7).toFixed(3) + ")";
                ctx.fill();
              }
            }
            requestAnimationFrame(draw);
          })(performance.now());
        }

        /* ================= DOT FIELDS: bubble dot grid on EVERY dark/blue section ================= */
        var gmx = -9999, gmy = -9999;
        document.addEventListener("mousemove", function(e){ gmx = e.clientX; gmy = e.clientY; }, {passive:true});
        document.addEventListener("mouseleave", function(){ gmx = -9999; gmy = -9999; });
        var dotFields = [];
        function buildField(f){
          var w = f.host.clientWidth, h = f.host.clientHeight;
          if (!w || !h) return;
          f.W = f.canvas.width = Math.floor(w);
          f.H = f.canvas.height = Math.floor(h);
          f.dots = [];
          var GAP = 17;
          for (var x = GAP / 2; x < w; x += GAP) {
            for (var y = GAP / 2; y < h; y += GAP) {
              f.dots.push({x: x, y: y, ox: 0, oy: 0});
            }
          }
        }
        function initDotFields(){
          if (reduced) return;
          var hosts = document.querySelectorAll(".page-hero, section.dark, .cta-band, footer");
          hosts.forEach(function(host){
            if (host.querySelector("canvas.dotfield")) return;
            host.classList.add("has-dots");
            if (window.getComputedStyle(host).position === "static") host.style.position = "relative";
            var c = document.createElement("canvas");
            c.className = "dotfield";
            c.setAttribute("aria-hidden", "true");
            host.insertBefore(c, host.firstChild);
            var f = {host: host, canvas: c, ctx: c.getContext("2d"), dots: [], W: 0, H: 0};
            dotFields.push(f);
            buildField(f);
          });
          var resizeTimer = null;
          window.addEventListener("resize", function(){
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function(){ dotFields.forEach(buildField); sizeFlyCanvas(); }, 180);
          });
          (function drawFields(){
            var vh = window.innerHeight, vw = window.innerWidth;
            for (var i = 0; i < dotFields.length; i++) {
              var f = dotFields[i];
              if (!f.dots.length) continue;
              var page = f.host.closest(".page");
              if (page && !page.classList.contains("active")) continue;
              var r = f.host.getBoundingClientRect();
              if (r.bottom < -40 || r.top > vh + 40) continue;
              if (f.canvas.width !== Math.floor(f.host.clientWidth) || f.canvas.height !== Math.floor(f.host.clientHeight)) buildField(f);
              var lx = gmx - r.left, ly = gmy - r.top;
              var ctx = f.ctx;
              ctx.clearRect(0, 0, f.W, f.H);
              var REP = 110;
              for (var j = 0; j < f.dots.length; j++) {
                var d = f.dots[j];
                var dx = (d.x + d.ox) - lx, dy = (d.y + d.oy) - ly;
                var dist = Math.sqrt(dx * dx + dy * dy);
                var tx = 0, ty = 0;
                if (dist < REP && dist > 0.01) {
                  var fo = (1 - dist / REP) * 26;
                  tx = (dx / dist) * fo; ty = (dy / dist) * fo;
                }
                d.ox += (tx - d.ox) * 0.13;
                d.oy += (ty - d.oy) * 0.13;
                var near = dist < REP ? (1 - dist / REP) : 0;
                ctx.beginPath();
                ctx.arc(d.x + d.ox, d.y + d.oy, 1.1 + near * 2.3, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(196,200,238," + (0.15 + near * 0.5).toFixed(3) + ")";
                ctx.fill();
              }
            }
            requestAnimationFrame(drawFields);
          })();
        }

        /* ================= SIDEBAR RAIL: dots fly A -> rail, and back ================= */
        var railState = "home"; /* home = dots in the A, rail hidden | flying | docked */
        var flyCv = document.getElementById("flyCanvas");
        var flyCtx = flyCv ? flyCv.getContext("2d") : null;
        function sizeFlyCanvas(){
          if (!flyCv) return;
          flyCv.width = Math.floor(window.innerWidth);
          flyCv.height = Math.floor(window.innerHeight);
        }
        sizeFlyCanvas();
        function aCenterViewport(){
          var cv = document.getElementById("dotsA");
          if (!cv) return {x: window.innerWidth * 0.79, y: window.innerHeight * 0.3};
          var r = cv.getBoundingClientRect();
          var g = window.__aGeom || {fx: 0.79, fy: 0.24};
          return {x: r.left + r.width * g.fx, y: r.top + r.height * g.fy};
        }
        function railCenters(){
          var out = [];
          document.querySelectorAll(".rail-item .rd").forEach(function(el){
            var r = el.getBoundingClientRect();
            out.push({x: r.left + r.width / 2, y: r.top + r.height / 2});
          });
          return out;
        }
        function flyDots(fromPts, toPts, onDone){
          if (!flyCtx) { onDone(); return; }
          sizeFlyCanvas();
          var dots = [];
          var mob = window.innerWidth <= 860;
          var N = mob ? 16 : 24;
          var xs = fromPts.map(function(q){ return q.x; }), ys = fromPts.map(function(q){ return q.y; });
          var clustered = (Math.max.apply(null, xs) - Math.min.apply(null, xs)) < 10;
          var txs = toPts.map(function(q){ return q.x; });
          var toClustered = (Math.max.apply(null, txs) - Math.min.apply(null, txs)) < 10;
          var jx = clustered ? (mob ? 78 : 150) : 10, jy = clustered ? (mob ? 62 : 110) : 10;
          var sjx = mob ? 68 : 150, sjy = mob ? 54 : 110;
          for (var i = 0; i < N; i++) {
            var s = fromPts[i % fromPts.length];
            var tg = toPts[i % toPts.length];
            var isKey = i < toPts.length;
            dots.push({
              sx: s.x + (Math.random() - 0.5) * jx,
              sy: s.y + (Math.random() - 0.5) * jy,
              tx: tg.x + (isKey ? (Math.random() - 0.5) * (toClustered ? 60 : 0) : (Math.random() - 0.5) * (toClustered ? sjx : 16)),
              ty: tg.y + (isKey ? (Math.random() - 0.5) * (toClustered ? 44 : 0) : (Math.random() - 0.5) * (toClustered ? sjy : 16)),
              bend: (Math.random() - 0.5) * 130,
              delay: Math.random() * 90,
              size: isKey ? 4.2 : 2 + Math.random() * 1.8
            });
          }
          var DUR = 600, t0 = performance.now();
          railState = "flying";
          (function step(now){
            var el = now - t0;
            flyCtx.clearRect(0, 0, flyCv.width, flyCv.height);
            var allDone = true;
            for (var i = 0; i < dots.length; i++) {
              var d = dots[i];
              var p = Math.min(1, Math.max(0, (el - d.delay) / DUR));
              if (p < 1) allDone = false;
              var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
              var mxp = (d.sx + d.tx) / 2, myp = (d.sy + d.ty) / 2 + d.bend;
              var ix = (1 - e) * (1 - e) * d.sx + 2 * (1 - e) * e * mxp + e * e * d.tx;
              var iy = (1 - e) * (1 - e) * d.sy + 2 * (1 - e) * e * myp + e * e * d.ty;
              flyCtx.beginPath();
              flyCtx.arc(ix, iy, d.size, 0, Math.PI * 2);
              flyCtx.fillStyle = "rgba(255,255,255,0.95)";
              flyCtx.fill();
            }
            if (!allDone && railState === "flying") requestAnimationFrame(step);
            else { flyCtx.clearRect(0, 0, flyCv.width, flyCv.height); onDone(); }
          })(t0);
        }
        function startFlyOut(){
          var targets = railCenters();
          if (!targets.length) { document.body.classList.add("rail-docked"); railState = "docked"; return; }
          var a = aCenterViewport();
          var from = []; for (var i = 0; i < 6; i++) from.push(a);
          flyDots(from, targets, function(){
            document.body.classList.add("rail-docked");
            railState = "docked";
          });
        }
        function startFlyBack(){
          document.body.classList.remove("rail-docked");
          var sources = railCenters();
          var a = aCenterViewport();
          if (!sources.length) { railState = "home"; return; }
          var to = []; for (var i = 0; i < 6; i++) to.push(a);
          flyDots(sources, to, function(){ railState = "home"; });
        }
        function checkRailFly(){
          if (currentPage !== "home") {
            document.body.classList.remove("rail-docked");
            railState = "home";
            return;
          }
          var heroEl0 = document.getElementById("sec-hero");
          /* EARLY trigger: fly as soon as the user scrolls a little (~10-15% of hero height, 80-120px) */
          var earlyThreshold = heroEl0 ? Math.max(80, Math.min(120, heroEl0.offsetHeight * 0.12)) : 100;
          if (reduced) {
            /* only an explicit OS reduced-motion setting skips the flight */
            var past0 = window.scrollY > earlyThreshold;
            document.body.classList.toggle("rail-docked", past0);
            railState = past0 ? "docked" : "home";
            return;
          }
          /* mouse AND touch, wide AND narrow: the dots always FLY — no fade-only fallback */
          var want = window.scrollY > earlyThreshold;
          if (want && railState === "home") startFlyOut();
          else if (!want && railState === "docked") startFlyBack();
        }

        /* ================= INIT ================= */
        initDotFields();
        showPage(parseRoute(), false);
        window.scrollTo(0, 0);
        onScrollFx();
      })();
