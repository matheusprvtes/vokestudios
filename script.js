/* =========================================================
   VOKE STUDIOS — LP Percursos e Personalizados
   Degradação elegante: sem este JS, todo o conteúdo,
   imagens, formulário e CTAs continuam visíveis e funcionais.
   ========================================================= */

/* ---------------------------------------------------------
   CONFIGURAÇÃO — EDITE APENAS ESTE BLOCO
--------------------------------------------------------- */
var VOKE = {
  // Endpoint do CRM/automação (ex.: webhook do n8n, RD Station, HubSpot).
  // Deixe "" para usar o fallback de WhatsApp abaixo.
  endpoint: "",

  // Fallback: WhatsApp comercial da Voke — DDI + DDD + número, só dígitos.
  whats: "",

  // reCAPTCHA v3 (invisível). Deixe "" para desativar sem quebrar o envio.
  recaptchaSiteKey: "",

  // Vídeo da vitrine (carregado sob demanda, não bloqueia a renderização).
  video: "assets/voke-2.mp4"
};

(function () {
  "use strict";

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---- Tracking: dataLayer (não quebra se ausente) ---- */
  function track(event, data) {
    var payload = { event: event };
    if (data) for (var k in data) payload[k] = data[k];
    if (window.dataLayer) window.dataLayer.push(payload);
  }

  /* ---- Ano do rodapé ---- */
  var ano = document.getElementById("ano");
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---- Navbar ---- */
  var nav = document.getElementById("nav");
  var burger = document.getElementById("burger");
  var menu = document.getElementById("menu");

  function onScrollNav() {
    if (nav) nav.classList.toggle("is-stuck", window.scrollY > 20);
  }
  onScrollNav();

  if (burger && menu) {
    burger.addEventListener("click", function () {
      var open = menu.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    });
    $$("a", menu).forEach(function (a) {
      a.addEventListener("click", function () {
        menu.classList.remove("is-open");
        burger.setAttribute("aria-expanded", "false");
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) {
        menu.classList.remove("is-open");
        burger.setAttribute("aria-expanded", "false");
        burger.focus();
      }
    });
  }

  /* ---- Coreografia de entrada (revelação em cascata) ---- */
  var reveals = $$(".reveal");
  if (!("IntersectionObserver" in window) || reduce) {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var group = en.target.parentElement ? $$(".reveal", en.target.parentElement) : [];
        var i = group.indexOf(en.target);
        en.target.style.transitionDelay = (i > 0 ? Math.min(i, 5) * 90 : 0) + "ms";
        en.target.classList.add("is-in");
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---- Parallax controlado + CTA fixo ---- */
  var pars = $$("[data-par]");
  var sticky = document.getElementById("cta-sticky");
  var hero = document.getElementById("hero");
  var ticking = false;

  function frame() {
    ticking = false;
    onScrollNav();

    if (!reduce) {
      var vh = window.innerHeight;
      pars.forEach(function (el) {
        // Só aplica parallax depois da revelação, para não anular a animação de entrada
        if (el.classList.contains("reveal") && !el.classList.contains("is-in")) return;
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var amt = parseFloat(el.getAttribute("data-par")) || 0.05;
        var offset = (r.top + r.height / 2 - vh / 2) * -amt;
        el.style.transform = "translate3d(0," + offset.toFixed(1) + "px,0)";
      });
    }

    if (sticky && hero) {
      var passed = hero.getBoundingClientRect().bottom < 0;
      sticky.classList.toggle("is-on", passed);
      document.body.classList.toggle("has-sticky", passed);
    }
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(frame); }
  }, { passive: true });
  window.addEventListener("resize", frame, { passive: true });
  frame();

  /* ---- FAQ (acordeão acessível) ---- */
  $$(".faq__i").forEach(function (item) {
    var q = $(".faq__q", item);
    if (!q) return;
    q.addEventListener("click", function () {
      var open = item.classList.toggle("is-open");
      q.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  /* ---- Vídeo sob demanda ---- */
  var film = document.getElementById("film");
  var filmBtn = document.getElementById("film-btn");
  if (film && filmBtn) {
    filmBtn.addEventListener("click", function () {
      if (!film.src) film.src = VOKE.video;
      var p = film.play();
      if (p && p.catch) p.catch(function () { /* autoplay bloqueado: o poster permanece */ });
      film.setAttribute("controls", "controls");
      film.parentElement.classList.add("is-playing");
      track("video_play", { video: "vitrine" });
    });
  }

  /* ---- Tracking de CTAs ---- */
  $$("[data-cta]").forEach(function (el) {
    el.addEventListener("click", function () {
      track("cta_click", { cta: el.getAttribute("data-cta") });
    });
  });

  /* =========================================================
     FORMULÁRIO — validação inline, anti-spam e envio
     ========================================================= */
  var form = document.getElementById("lead-form");
  if (form) {
    var fail = document.getElementById("form-fail");
    var consent = $("#consent", form);
    var submitBtn = $("button[type=submit]", form);
    var submitLabel = submitBtn ? submitBtn.textContent : "";

    /* Sanitização: remove tags e caracteres de controle antes de enviar */
    function clean(v) {
      return String(v == null ? "" : v)
        .replace(/<[^>]*>/g, "")
        .replace(/[\u0000-\u001F\u007F]/g, " ")
        .trim()
        .slice(0, 1200);
    }

    function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()); }
    function validPhone(v) { var d = v.replace(/\D/g, ""); return d.length >= 10 && d.length <= 13; }

    function fieldOf(el) { return el.closest(".field"); }

    function checkField(el, silent) {
      var wrap = fieldOf(el);
      if (!wrap) return true;
      var v = el.value.trim();
      var ok = true;

      if (el.id === "email") ok = validEmail(v);
      else if (el.id === "whats") ok = validPhone(v);
      else if (el.hasAttribute("required")) ok = v.length > (el.tagName === "TEXTAREA" ? 9 : 1);

      wrap.classList.toggle("field--filled", v.length > 0);
      if (silent && !v) { wrap.classList.remove("field--error", "field--ok"); return ok; }
      wrap.classList.toggle("field--error", !ok);
      wrap.classList.toggle("field--ok", ok && v.length > 0);
      return ok;
    }

    var fields = $$("input, select, textarea", form).filter(function (el) {
      return el.type !== "checkbox" && el.type !== "hidden" && !el.closest(".hp");
    });

    fields.forEach(function (el) {
      el.addEventListener("input", function () {
        var w = fieldOf(el);
        checkField(el, !(w && w.classList.contains("field--error")));
      });
      el.addEventListener("change", function () { checkField(el, false); });
      el.addEventListener("blur", function () { if (el.value.trim()) checkField(el, false); });
    });

    if (consent) {
      consent.addEventListener("change", function () {
        consent.closest(".consent").classList.toggle("is-invalid", !consent.checked);
      });
    }

    /* reCAPTCHA v3 (invisível) — carregado só se houver chave configurada */
    function loadRecaptcha() {
      if (!VOKE.recaptchaSiteKey || window.grecaptcha) return;
      var s = document.createElement("script");
      s.src = "https://www.google.com/recaptcha/api.js?render=" + VOKE.recaptchaSiteKey;
      s.async = true; s.defer = true;
      document.head.appendChild(s);
    }
    form.addEventListener("focusin", loadRecaptcha, { once: true });

    function getToken() {
      return new Promise(function (resolve) {
        if (!VOKE.recaptchaSiteKey || !window.grecaptcha || !window.grecaptcha.execute) return resolve("");
        window.grecaptcha.ready(function () {
          window.grecaptcha.execute(VOKE.recaptchaSiteKey, { action: "lead" })
            .then(resolve).catch(function () { resolve(""); });
        });
      });
    }

    function waLink(msg) {
      return "https://wa.me/" + VOKE.whats + "?text=" + encodeURIComponent(msg);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (fail) fail.hidden = true;

      // Honeypot: campo invisível preenchido = bot
      var hp = $(".hp input", form);
      if (hp && hp.value) { form.classList.add("is-sent"); return; }

      var ok = true;
      fields.forEach(function (el) { if (!checkField(el, false)) ok = false; });

      if (consent && !consent.checked) {
        ok = false;
        consent.closest(".consent").classList.add("is-invalid");
      }

      if (!ok) {
        var first = $(".field--error input, .field--error select, .field--error textarea", form);
        if (first) {
          first.focus();
          first.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
        }
        return;
      }

      var data = {
        origem: "LP Percursos e Personalizados — Voke Studios",
        nome: clean($("#nome", form).value),
        email: clean($("#email", form).value),
        whatsapp: clean($("#whats", form).value),
        tipo: clean($("#tipo", form).value),
        finalidade: clean($("#finalidade", form).value),
        historia: clean($("#historia", form).value)
      };

      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Enviando..."; }

      getToken().then(function (token) {
        if (token) data.recaptchaToken = token;

        function done() {
          track("lead_form_submit", { form: "briefing-percursos" });
          if (typeof window.fbq === "function") window.fbq("track", "Lead");
          form.classList.add("is-sent");
          form.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
        }

        function fallbackWhats() {
          if (!VOKE.whats) return done();
          var msg = "Olá, Voke! Quero transformar meu percurso em um quadro personalizado.\n\n" +
            "Nome: " + data.nome + "\n" +
            "E-mail: " + data.email + "\n" +
            "WhatsApp: " + data.whatsapp + "\n" +
            "Tipo de percurso: " + data.tipo + "\n" +
            "Finalidade: " + data.finalidade + "\n" +
            "História: " + data.historia;
          done();
          setTimeout(function () { window.open(waLink(msg), "_blank", "noopener"); }, 500);
        }

        if (!VOKE.endpoint) return fallbackWhats();

        fetch(VOKE.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        }).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          done();
        }).catch(function () {
          // Feedback empático: nunca expor erro cru ao usuário
          if (fail) fail.hidden = false;
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitLabel; }
        });
      });
    });
  }

  /* ---- Banner de cookies (LGPD) ---- */
  var cookie = document.getElementById("cookie");
  var KEY = "voke_percursos_cookie_consent";
  try {
    if (cookie && !localStorage.getItem(KEY)) setTimeout(function () { cookie.hidden = false; }, 1400);
  } catch (e) { /* localStorage bloqueado: segue sem banner persistente */ }

  function setConsent(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    if (cookie) cookie.hidden = true;
    track("cookie_consent", { value: v });
  }
  var ok1 = document.getElementById("cookie-ok");
  var no1 = document.getElementById("cookie-no");
  if (ok1) ok1.addEventListener("click", function () { setConsent("accepted"); });
  if (no1) no1.addEventListener("click", function () { setConsent("declined"); });

})();
