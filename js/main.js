/* Impact Strides — site scripts */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  /* ---------- Config: change these when going live ---------- */
  var CONTACT_EMAIL = "pushkar@impactstrides.com";
  // Optional: paste a Formspree (or similar) endpoint to receive form submissions
  // without opening the visitor's mail app, e.g. "https://formspree.io/f/abcdwxyz"
  var FORM_ENDPOINT = "";

  var body = document.body;
  var header = document.querySelector(".site-header");

  /* Mobile nav */
  var toggle = document.querySelector(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll(".nav-links a").forEach(function (a) {
      a.addEventListener("click", function () { body.classList.remove("nav-open"); });
    });
  }

  /* Header background on scroll */
  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Active nav link */
  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    if ((a.getAttribute("href") || "").toLowerCase() === page) a.classList.add("active");
  });

  /* Footer year */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Reveal on scroll + counters */
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var dur = 1600, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("visible");
        e.target.querySelectorAll("[data-count]").forEach(countUp);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("visible"); });
  }

  /* Pause background videos when off-screen (saves battery / bandwidth) */
  if ("IntersectionObserver" in window) {
    var vo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    });
    document.querySelectorAll("video[data-autoplay]").forEach(function (v) { vo.observe(v); });
  }

  /* Solutions sub-nav highlighting */
  var subLinks = document.querySelectorAll(".subnav a");
  if (subLinks.length && "IntersectionObserver" in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        subLinks.forEach(function (l) {
          l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll(".solution").forEach(function (s) { so.observe(s); });
  }

  /* Blog: category filters */
  var filterBtns = document.querySelectorAll(".filter-btn");
  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cat = btn.getAttribute("data-filter");
      filterBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
      document.querySelectorAll(".post").forEach(function (p) {
        p.classList.toggle("hide", cat !== "all" && p.getAttribute("data-cat") !== cat);
      });
    });
  });

  /* Blog: article reader modal */
  var modal = document.getElementById("article-modal");
  if (modal) {
    var mImg = modal.querySelector("img");
    var mContent = modal.querySelector(".modal-content");
    var lastFocus = null;
    function openArticle(id) {
      var tpl = document.getElementById(id);
      if (!tpl) return;
      lastFocus = document.activeElement;
      mImg.src = tpl.getAttribute("data-img");
      mImg.alt = tpl.getAttribute("data-alt") || "";
      mContent.innerHTML = tpl.innerHTML;
      modal.classList.add("open");
      body.style.overflow = "hidden";
      modal.querySelector(".modal-close").focus();
      if (history.replaceState) history.replaceState(null, "", "#" + id);
    }
    function closeArticle() {
      modal.classList.remove("open");
      body.style.overflow = "";
      if (history.replaceState) history.replaceState(null, "", location.pathname);
      if (lastFocus) lastFocus.focus();
    }
    document.querySelectorAll("[data-article]").forEach(function (el) {
      el.addEventListener("click", function (ev) { ev.preventDefault(); openArticle(el.getAttribute("data-article")); });
    });
    modal.addEventListener("click", function (ev) { if (ev.target === modal) closeArticle(); });
    modal.querySelector(".modal-close").addEventListener("click", closeArticle);
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && modal.classList.contains("open")) closeArticle(); });
    if (location.hash && document.getElementById(location.hash.slice(1)) && location.hash.indexOf("#post-") === 0) {
      openArticle(location.hash.slice(1));
    }
  }

  /* Newsletter */
  document.querySelectorAll(".newsletter").forEach(function (f) {
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var email = f.querySelector("input").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert("Please enter a valid email address."); return; }
      window.location.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent("Newsletter subscription") +
        "&body=" + encodeURIComponent("Please subscribe " + email + " to the Impact Strides insights newsletter.");
    });
  });

  /* Contact form */
  var form = document.getElementById("contact-form");
  if (form) {
    var status = form.querySelector(".form-status");
    function show(msg, ok) { status.textContent = msg; status.className = "form-status " + (ok ? "ok" : "err"); }
    // Pre-select a sector if linked as contact.html?sector=wind
    var qs = new URLSearchParams(location.search).get("sector");
    if (qs) { var box = form.querySelector('input[name="sectors"][value="' + qs + '"]'); if (box) box.checked = true; }
    var qt = new URLSearchParams(location.search).get("type");
    if (qt && form.querySelector('#type option[value="' + qt + '"]')) form.querySelector("#type").value = qt;

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var data = new FormData(form);
      var name = (data.get("name") || "").trim();
      var email = (data.get("email") || "").trim();
      var message = (data.get("message") || "").trim();
      if (!name || !email || !message) { show("Please fill in your name, email and message.", false); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { show("Please enter a valid email address.", false); return; }
      var sectors = data.getAll("sectors").join(", ") || "Not specified";

      if (FORM_ENDPOINT) {
        fetch(FORM_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (r) {
            if (!r.ok) throw new Error();
            form.reset(); show("Thank you, " + name + "! Our team will get back to you within 2 business days.", true);
          })
          .catch(function () { show("Sorry, something went wrong. Please email us at " + CONTACT_EMAIL + ".", false); });
        return;
      }
      var lines = [
        "Name: " + name,
        "Email: " + email,
        "Company: " + (data.get("company") || "-"),
        "Phone: " + (data.get("phone") || "-"),
        "Technologies: " + sectors,
        "Portfolio size: " + (data.get("capacity") || "-"),
        "Interested in: " + ((form.querySelector("#type").selectedOptions[0] || {}).text || "-"),
        "",
        message
      ];
      window.location.href = "mailto:" + CONTACT_EMAIL + "?subject=" +
        encodeURIComponent("Website enquiry from " + name) + "&body=" + encodeURIComponent(lines.join("\n"));
      show("Thanks, " + name + "! Your email app should open with your message ready to send.", true);
    });
  }
})();

/* ---------- v2: asset-management interactions ---------- */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Generic tabs: <div data-tabs> with .tab-btn[data-tab=id] and .tab-panel#id */
  document.querySelectorAll("[data-tabs]").forEach(function (box) {
    var btns = box.querySelectorAll(".tab-btn");
    btns.forEach(function (b) {
      b.setAttribute("role", "tab");
      b.addEventListener("click", function () {
        btns.forEach(function (x) { x.classList.toggle("active", x === b); x.setAttribute("aria-selected", x === b); });
        box.querySelectorAll(".tab-panel").forEach(function (p) { var on = p.id === b.getAttribute("data-tab"); p.classList.toggle("active", on); p.classList.toggle("switched", on); });
      });
    });
  });

  /* Live dashboard (sample data) */
  var gen = document.getElementById("dash-gen");
  if (gen) {
    var mwh = 1284.6;
    var soc = document.getElementById("dash-soc"), socTxt = document.getElementById("dash-soc-txt"), socVal = 64;
    var ticker = document.getElementById("dash-ticker");
    var msgs = [
      "Wind WTG-14: yaw misalignment detected, est. loss 1.8 MWh/day. Work order raised.",
      "Solar Block B: soiling loss above 3%. Cleaning cycle scheduled for tomorrow.",
      "BESS: evening peak discharge complete, revenue booked for 18:00 to 21:00.",
      "Inverter INV-07 back online after 42 min. O&M SLA within limits.",
      "Grid curtailment notice: 20 MW for 2 h. Battery charging to absorb surplus."
    ];
    var i = 0;
    if (!reduce) {
      setInterval(function () {
        mwh += Math.random() * 1.6;
        gen.textContent = mwh.toLocaleString("en-IN", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
        socVal = Math.max(20, Math.min(95, socVal + (Math.random() - 0.45) * 4));
        if (soc) soc.style.width = socVal + "%";
        if (socTxt) socTxt.textContent = Math.round(socVal) + "%";
      }, 1500);
      setInterval(function () {
        i = (i + 1) % msgs.length;
        ticker.style.opacity = 0;
        setTimeout(function () { ticker.textContent = msgs[i]; ticker.style.opacity = 1; }, 400);
      }, 4200);
    }
  }

  /* Loss waterfall */
  var wf = document.getElementById("wf");
  if (wf) {
    var cols = [
      { k: "Expected energy", t: "total", info: ["Expected energy", "What the plant should produce given the actual sun and wind on site. We calculate it with a physics-based model (a digital twin), so it is our benchmark."], fix: ["The benchmark", "Every loss is measured against this number, so you always know exactly how much energy is missing and why."] },
      { k: "Soiling & dust", t: "loss", u: 3.0, m: 1.2, info: ["Soiling & dust", "Dust, bird droppings and pollution on solar panels block sunlight. In dry, dusty regions this loss can build up fast."], fix: ["How we recover it", "We track soiling daily and trigger cleaning when the energy saved is worth more than the cleaning cost, rather than on a fixed calendar."] },
      { k: "Equipment downtime", t: "loss", u: 2.6, m: 0.7, info: ["Equipment downtime", "Inverters, turbines, transformers or batteries that trip or fail produce nothing until someone notices and fixes them."], fix: ["How we recover it", "24/7 monitoring raises an alert within minutes. A work order goes to the field team, and we track repair time against the O&M contract."] },
      { k: "Grid curtailment", t: "loss", u: 2.0, m: 1.4, info: ["Grid curtailment", "When the grid can't accept power, the plant is told to reduce output. Some of this can't be avoided, but much of it goes unclaimed or unmanaged."], fix: ["How we recover it", "We log every curtailment event, file for compensation where the PPA allows, and use storage to absorb surplus energy."] },
      { k: "Under-performance", t: "loss", u: 1.8, m: 0.6, info: ["Under-performance", "Equipment that runs, but below its potential: a misaligned turbine, a failing string or a drifting sensor. It is invisible without analytics."], fix: ["How we recover it", "Analytics compare every component with its expected output and its neighbours, and flag the ones that quietly underperform."] },
      { k: "Degradation & other", t: "loss", u: 0.8, m: 0.7, info: ["Degradation & other", "Natural ageing of panels and batteries, plus small electrical losses. This loss is largely unavoidable."], fix: ["How we manage it", "We verify that degradation stays within warranty limits and build up evidence to support warranty claims when it doesn't."] },
      { k: "Actual energy", t: "final", info: ["Actual energy", "What the plant actually delivered and got paid for. The gap between expected and actual energy is revenue you're missing."], fix: ["The result", "Closing even a few percentage points of this gap goes straight to the bottom line, year after year, for 25+ years."] }
    ];
    var mode = "u", MIN = 80, MAX = 100;
    var pct = function (v) { return ((v - MIN) / (MAX - MIN)) * 100; };
    var labels = document.getElementById("wf-labels");
    cols.forEach(function (c, idx) {
      var col = document.createElement("div");
      col.className = "wf-col"; col.tabIndex = 0;
      col.setAttribute("role", "button"); col.setAttribute("aria-label", c.k);
      col.innerHTML = '<div class="wf-bar ' + c.t + '"></div><div class="wf-val"></div>';
      col.addEventListener("click", function () { select(idx); });
      col.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(idx); } });
      wf.appendChild(col); c.el = col;
      var l = document.createElement("div"); l.textContent = c.k; labels.appendChild(l);
    });
    function render() {
      var cum = 100;
      cols.forEach(function (c) {
        var bar = c.el.querySelector(".wf-bar"), val = c.el.querySelector(".wf-val"), top, bottom, text;
        if (c.t === "total") { bottom = 0; top = pct(100); text = "100%"; }
        else if (c.t === "loss") { var v = c[mode]; bottom = pct(cum - v); top = pct(cum); cum -= v; text = "-" + v.toFixed(1) + "%"; }
        else { bottom = 0; top = pct(cum); text = cum.toFixed(1) + "%"; }
        bar.style.bottom = bottom + "%"; bar.style.height = Math.max(top - bottom, 0.8) + "%";
        val.style.bottom = "calc(" + top + "% + 6px)"; val.textContent = text;
      });
      document.getElementById("wf-actual").textContent = cum.toFixed(1) + "%";
    }
    var infoA = document.getElementById("wf-info-a"), infoB = document.getElementById("wf-info-b");
    function select(idx) {
      cols.forEach(function (c, j) { c.el.classList.toggle("sel", j === idx); });
      var c = cols[idx];
      infoA.innerHTML = "<h4>" + c.info[0] + "</h4><p>" + c.info[1] + "</p>";
      infoB.innerHTML = "<h4>" + c.fix[0] + "</h4><p>" + c.fix[1] + "</p>";
    }
    document.querySelectorAll("[data-wf]").forEach(function (b) {
      b.addEventListener("click", function () {
        mode = b.getAttribute("data-wf");
        document.querySelectorAll("[data-wf]").forEach(function (x) { x.classList.toggle("active", x === b); });
        render();
      });
    });
    render(); select(2);
  }

  /* Revenue-at-stake calculator */
  var calc = document.getElementById("calc");
  if (calc) {
    var $ = function (id) { return document.getElementById(id); };
    var crore = function (rs) { return "₹ " + (rs / 1e7).toLocaleString("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: 2 }) + " Cr"; };
    function update() {
      var cuf = parseFloat((calc.querySelector('input[name="tech"]:checked') || {}).value || 0.2);
      var mw = +$("c-mw").value, tariff = +$("c-tariff").value, up = +$("c-up").value / 100;
      $("o-mw").textContent = mw + " MW";
      $("o-tariff").textContent = "₹ " + tariff.toFixed(2) + "/kWh";
      $("o-up").textContent = (up * 100).toFixed(1) + "%";
      var mwhYr = mw * 8760 * cuf, rev = mwhYr * 1000 * tariff, extraRev = rev * up, extraMwh = mwhYr * up;
      $("r-extra").textContent = crore(extraRev) + " / year";
      $("r-gen").textContent = (mwhYr / 1000).toLocaleString("en-IN", { maximumFractionDigits: 0 }) + " million units (GWh)";
      $("r-rev").textContent = crore(rev) + " / year";
      $("r-life").textContent = crore(extraRev * 20);
      $("r-co2").textContent = Math.round(extraMwh * 0.71).toLocaleString("en-IN") + " t CO₂ / year";
    }
    calc.addEventListener("input", update);
    update();
  }
})();
