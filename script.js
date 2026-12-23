const currentYear = document.querySelector("#current-year");

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

document.documentElement.classList.add("fw-js");

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function tagSpHeroEnters() {
  document.querySelectorAll(".sp-hero .container").forEach((container) => {
    const eyebrow = container.querySelector(".eyebrow");
    const h1 = container.querySelector("h1");
    const lead = container.querySelector("p:not(.eyebrow)");
    if (eyebrow && !eyebrow.hasAttribute("data-fw-enter")) {
      eyebrow.setAttribute("data-fw-enter", "left");
      eyebrow.setAttribute("data-fw-enter-immediate", "true");
    }
    if (h1 && !h1.hasAttribute("data-fw-enter")) {
      h1.setAttribute("data-fw-enter", "left");
      h1.setAttribute("data-fw-enter-immediate", "true");
      h1.style.setProperty("--fw-enter-delay", "80ms");
    }
    if (lead && !lead.hasAttribute("data-fw-enter")) {
      lead.setAttribute("data-fw-enter", "left");
      lead.setAttribute("data-fw-enter-immediate", "true");
      lead.style.setProperty("--fw-enter-delay", "160ms");
    }
  });
}

function initEnterAnimations() {
  tagSpHeroEnters();
  const items = document.querySelectorAll("[data-fw-enter]");
  if (prefersReducedMotion()) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  document.querySelectorAll('[data-fw-enter-immediate="true"]').forEach((el) => {
    el.classList.add("is-visible");
  });
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries, activeObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        activeObserver.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
  );
  document
    .querySelectorAll('[data-fw-enter]:not([data-fw-enter-immediate="true"]):not(.is-visible)')
    .forEach((el) => observer.observe(el));
}

initEnterAnimations();

(function initContactCutout() {
  const section = document.querySelector(".contact-section");
  if (!section || !section.querySelector(".contact-cutout")) return;

  if (prefersReducedMotion()) {
    section.classList.add("contact-ready");
    return;
  }

  if (!("IntersectionObserver" in window)) {
    section.classList.add("contact-ready");
    return;
  }

  const observer = new IntersectionObserver(
    (entries, activeObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        section.classList.add("contact-ready");
        activeObserver.unobserve(section);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );
  observer.observe(section);
})();

// ---- Formspree AJAX submission ----
const FW_ATTRIBUTION_KEY = "fw_attribution_v1";
const FW_UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

function readStoredAttribution() {
  try {
    const raw = sessionStorage.getItem(FW_ATTRIBUTION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (_) {
    return null;
  }
}

function writeStoredAttribution(payload) {
  try {
    sessionStorage.setItem(FW_ATTRIBUTION_KEY, JSON.stringify(payload));
  } catch (_) {
    /* private mode / quota — ignore */
  }
}

function captureFirstTouchAttribution() {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = {};
  let hasUtm = false;
  FW_UTM_KEYS.forEach((key) => {
    const value = (params.get(key) || "").trim();
    fromUrl[key] = value;
    if (value) hasUtm = true;
  });
  const existing = readStoredAttribution();
  if (existing && !hasUtm) return existing;

  const payload = {
    ...fromUrl,
    referrer: (document.referrer || (existing && existing.referrer) || "").trim(),
    landing_url: window.location.href,
    captured_at: new Date().toISOString(),
  };
  if (hasUtm || payload.referrer) {
    writeStoredAttribution(payload);
  }
  return payload;
}

function currentUtmParams() {
  const params = new URLSearchParams(window.location.search);
  const stored = readStoredAttribution() || {};
  return FW_UTM_KEYS.reduce((acc, key) => {
    acc[key] = (params.get(key) || "").trim() || stored[key] || "";
    return acc;
  }, {});
}

function setHiddenValue(form, name, value) {
  const field = form.querySelector(`input[type="hidden"][name="${name}"]`);
  if (field) field.value = value || "";
}

function populateLeadAttribution(form) {
  const stored = captureFirstTouchAttribution() || {};
  const utms = currentUtmParams();
  setHiddenValue(form, "page_url", window.location.href);
  setHiddenValue(form, "page_title", document.title);
  setHiddenValue(
    form,
    "referrer",
    (document.referrer || "").trim() || stored.referrer || "",
  );
  Object.entries(utms).forEach(([key, value]) => setHiddenValue(form, key, value));
}

captureFirstTouchAttribution();

function trackConversionEvent(eventName, params = {}) {
  if (typeof window.clarity === "function") {
    try { window.clarity("event", eventName); } catch (e) {}
  }
  if (typeof gtag !== "function") return;
  gtag("event", eventName, {
    page_location: window.location.href,
    page_title: document.title,
    ...params,
  });
}

function validateEstimateForm(form) {
  const gotcha = form.querySelector('input[name="_gotcha"]');
  if (gotcha && gotcha.value.trim()) {
    return "bot";
  }

  form.querySelectorAll("input:not([type='hidden']), textarea, select").forEach((field) => {
    if (typeof field.value === "string") {
      field.value = field.value.trim();
    }
    field.setCustomValidity("");
  });

  const name = form.querySelector('input[name="name"]');
  if (name && name.value.length < 2) {
    name.setCustomValidity("Please enter your name.");
    name.reportValidity();
    return false;
  }

  const phone = form.querySelector('input[name="phone"]');
  if (phone) {
    const digits = phone.value.replace(/\D/g, "");
    if (digits.length < 10) {
      phone.setCustomValidity("Please enter a valid 10-digit phone number.");
      phone.reportValidity();
      return false;
    }
  }

  const service = form.querySelector('select[name="service"]');
  if (service && !service.value.trim()) {
    service.setCustomValidity("Please select a service.");
    service.reportValidity();
    return false;
  }

  const message = form.querySelector('textarea[name="message"]');
  if (message && message.value.length < 5) {
    message.setCustomValidity("Please describe what you need (at least a few words).");
    message.reportValidity();
    return false;
  }

  if (!form.checkValidity()) {
    form.reportValidity();
    return false;
  }

  return true;
}

function bindEstimateForm(form) {
  if (!form || form.dataset.bound === "true") return;
  if (form.dataset.formMode === "email" || form.action.startsWith("mailto:")) return;
  // FormSubmit uses a normal browser POST so the first submission can trigger activation email delivery.
  if (form.dataset.formMode === "formsubmit") return;
  const success =
    document.getElementById(`${form.id}-success`) ||
    form.parentElement.querySelector(".form-success");
  if (!success) return;

  form.dataset.bound = "true";
  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    const validation = validateEstimateForm(form);
    if (validation === "bot") {
      form.hidden = true;
      success.hidden = false;
      return;
    }
    if (!validation) return;

    const submitBtn = form.querySelector("[type='submit']");
    const originalText = submitBtn.textContent;

    populateLeadAttribution(form);
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";

    try {
      const res = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });

      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (res.ok) {
        submitBtn.textContent = "Sent!";
        trackConversionEvent("generate_lead", {
          event_category: "form",
          event_label: form.id || "estimate_form",
          form_id: form.id || "",
          service: (form.querySelector('[name="service"]') && form.querySelector('[name="service"]').value) || "",
          form_page: (form.querySelector('[name="page"]') && form.querySelector('[name="page"]').value) || "",
        });
        setTimeout(() => {
          form.hidden = true;
          success.hidden = false;
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }, 1800);
      } else {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        const msg =
          (data && (data.error || data.message)) ||
          "Something went wrong. Please email tyler@faithworksclearing.com directly.";
        alert(msg);
      }
    } catch {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
      alert("Could not send. Please email tyler@faithworksclearing.com directly.");
    }
  });
}

document.querySelectorAll(".contact-form").forEach(bindEstimateForm);


// ---- Mobile sticky call bar (phones/tablets; added 2026-11-17 for call conversion) ----
(function initMobileCallbar() {
  if (!document.body || document.querySelector(".fw-callbar")) return;
  const onContact = /\/contact(\.html)?$/.test(window.location.pathname);
  const bar = document.createElement("div");
  bar.className = "fw-callbar" + (onContact ? " fw-callbar--two" : "");
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Call, text or request a free estimate");
  const phoneIcon = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/></svg>';
  bar.innerHTML =
    '<a class="fw-callbar__call" href="tel:+18632721596" aria-label="Call (863) 272-1596">' + phoneIcon + '<span>Call Now</span></a>' +
    '<a class="fw-callbar__text" href="sms:+18632721596" aria-label="Text photos to (863) 272-1596"><span>Text Photos</span></a>' +
    (onContact ? "" : '<a class="fw-callbar__est" href="/contact.html"><span>Free Estimate</span></a>');
  document.body.appendChild(bar);
  document.body.classList.add("fw-has-callbar");
  const est = bar.querySelector(".fw-callbar__est");
  if (est) {
    est.addEventListener("click", () => {
      trackConversionEvent("estimate_click", { event_category: "contact", cta_location: "sticky_bar" });
    });
  }
})();

document.querySelectorAll('a[href^="tel:"]').forEach((link) => {
  link.addEventListener("click", () => {
    const href = link.getAttribute("href") || "";
    if (!href.startsWith("tel:")) return;
    trackConversionEvent("phone_click", {
      event_category: "contact",
      event_label: href,
      link_text: link.textContent.trim().replace(/\s+/g, " "),
      cta_location: link.closest(".fw-callbar")
        ? "sticky_bar"
        : link.closest(".fw-sp-hero-cta")
        ? "subpage_hero"
        : link.closest(".fw-scope-builder")
        ? "scope_builder"
        : link.closest("header")
        ? "header"
        : link.closest("footer")
          ? "footer"
          : link.closest("aside")
            ? "sidebar"
            : "body",
    });
  });
});

// ---- Nav mega menus (desktop flyout + mobile accordion) ----
(function initNavMegaMenus() {
  const HOVER_CLOSE_DELAY = 220;
  const MQ_DESKTOP = window.matchMedia("(min-width: 1201px)");

  function closeDesktopBranches(menu, except) {
    if (!menu) return;
    menu.querySelectorAll(".fw-services-mega__item--branch.subnav-open").forEach((item) => {
      if (item === except) return;
      item.classList.remove("subnav-open");
      const btn = item.querySelector(".subnav-toggle");
      const flyout = item.querySelector(".fw-services-mega__flyout");
      if (btn) btn.setAttribute("aria-expanded", "false");
      if (flyout) {
        item.classList.remove("is-flyout-left");
        flyout.classList.remove("is-open-left");
      }
    });
  }

  function placeMenu(wrap) {
    if (!MQ_DESKTOP.matches) return;
    const btn = wrap.querySelector(".nav-dropdown-btn");
    const menu = wrap.querySelector(".nav-dropdown-menu");
    if (!btn || !menu) return;

    const rect = btn.getBoundingClientRect();
    const gap = 6;
    const menuWidth = Math.max(menu.offsetWidth || 272, 272);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - menuWidth - 12));
    // Anchor to the trigger, not to the bottom of the logo and sticky header.
    const top = Math.min(rect.bottom + gap, window.innerHeight - 24);

    menu.style.setProperty("--fw-menu-top", Math.round(top) + "px");
    menu.style.setProperty("--fw-menu-left", Math.round(left) + "px");
  }

  function placeFlyout(item) {
    if (!MQ_DESKTOP.matches) return;
    const flyout = item.querySelector(".fw-services-mega__flyout");
    if (!flyout) return;

    const rect = item.getBoundingClientRect();
    const approxWidth = Math.max(flyout.offsetWidth || 252, 252);
    const openLeft = rect.right + 8 + approxWidth > window.innerWidth - 12;
    item.classList.toggle("is-flyout-left", openLeft);
    flyout.classList.toggle("is-open-left", openLeft);
  }

  function setDropdownOpen(wrap, open) {
    const dropdownBtn = wrap.querySelector(".nav-dropdown-btn");
    const dropdownMenu = wrap.querySelector(".nav-dropdown-menu");
    if (!dropdownBtn || !dropdownMenu) return;
    dropdownBtn.setAttribute("aria-expanded", String(open));
    wrap.classList.toggle("is-open", open);
    if (open) {
      placeMenu(wrap);
    } else {
      closeDesktopBranches(dropdownMenu);
      dropdownMenu.style.removeProperty("--fw-menu-top");
      dropdownMenu.style.removeProperty("--fw-menu-left");
    }
  }

  function closeAllDesktopDropdowns(exceptWrap) {
    document.querySelectorAll(".nav-dropdown-wrap").forEach((wrap) => {
      if (wrap === exceptWrap) return;
      setDropdownOpen(wrap, false);
    });
  }

  function repositionOpenMenus() {
    document.querySelectorAll(".nav-dropdown-wrap.is-open").forEach((wrap) => {
      placeMenu(wrap);
      wrap.querySelectorAll(".fw-services-mega__item--branch.subnav-open").forEach((item) => {
        placeFlyout(item);
      });
    });
  }

  document.querySelectorAll(".nav-dropdown-wrap").forEach((wrap) => {
    const dropdownBtn = wrap.querySelector(".nav-dropdown-btn");
    const dropdownMenu = wrap.querySelector(".nav-dropdown-menu");
    if (!dropdownBtn || !dropdownMenu) return;

    let closeTimer = null;

    const cancelClose = () => {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
    };

    const scheduleClose = () => {
      cancelClose();
      closeTimer = setTimeout(() => setDropdownOpen(wrap, false), HOVER_CLOSE_DELAY);
    };

    const openDropdown = () => {
      if (!MQ_DESKTOP.matches) return;
      cancelClose();
      closeAllDesktopDropdowns(wrap);
      setDropdownOpen(wrap, true);
    };

    wrap.addEventListener("mouseenter", openDropdown);
    wrap.addEventListener("mouseleave", scheduleClose);
    dropdownMenu.addEventListener("mouseenter", cancelClose);
    dropdownMenu.addEventListener("mouseleave", scheduleClose);
    wrap.addEventListener("focusin", openDropdown);
    wrap.addEventListener("focusout", (e) => {
      if (!wrap.contains(e.relatedTarget) && !dropdownMenu.contains(e.relatedTarget)) {
        scheduleClose();
      }
    });

    dropdownMenu.querySelectorAll(".fw-services-mega__item--branch").forEach((item) => {
      const btn = item.querySelector(".subnav-toggle");
      if (!btn) return;

      let branchTimer = null;

      const openBranch = () => {
        if (branchTimer) clearTimeout(branchTimer);
        closeDesktopBranches(dropdownMenu, item);
        item.classList.add("subnav-open");
        btn.setAttribute("aria-expanded", "true");
        requestAnimationFrame(() => placeFlyout(item));
      };

      const scheduleBranchClose = () => {
        if (branchTimer) clearTimeout(branchTimer);
        branchTimer = setTimeout(() => {
          if (!item.matches(":hover") && !item.contains(document.activeElement)) {
            item.classList.remove("subnav-open");
            btn.setAttribute("aria-expanded", "false");
          }
        }, HOVER_CLOSE_DELAY);
      };

      item.addEventListener("mouseenter", openBranch);
      item.addEventListener("mouseleave", scheduleBranchClose);
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const opening = !item.classList.contains("subnav-open");
        closeDesktopBranches(dropdownMenu, opening ? item : null);
        item.classList.toggle("subnav-open", opening);
        btn.setAttribute("aria-expanded", String(opening));
        if (opening) requestAnimationFrame(() => placeFlyout(item));
      });
    });

    dropdownBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!MQ_DESKTOP.matches) return;
      const expanded = dropdownBtn.getAttribute("aria-expanded") === "true";
      if (expanded) setDropdownOpen(wrap, false);
      else openDropdown();
    });

    dropdownMenu.addEventListener("click", (e) => e.stopPropagation());
  });

  document.addEventListener("click", () => closeAllDesktopDropdowns());
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllDesktopDropdowns();
  });
  window.addEventListener("scroll", repositionOpenMenus, { passive: true });
  window.addEventListener("resize", () => {
    if (!MQ_DESKTOP.matches) closeAllDesktopDropdowns();
    else repositionOpenMenus();
  });

  function resetMobileBranches() {
    document.querySelectorAll(".fw-mm-item--branch.fw-mm-item--open").forEach((item) => {
      item.classList.remove("fw-mm-item--open");
      const btn = item.querySelector(".fw-mm-trigger");
      const submenu = item.querySelector(".fw-mm-submenu");
      if (btn) btn.setAttribute("aria-expanded", "false");
      if (submenu) submenu.hidden = true;
    });
  }

  document.querySelectorAll(".fw-mm-item--branch > .fw-mm-trigger").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const item = btn.closest(".fw-mm-item--branch");
      const submenu = document.getElementById(btn.getAttribute("aria-controls"));
      if (!item) return;
      const opening = !item.classList.contains("fw-mm-item--open");
      const parent = item.parentElement;
      if (parent) {
        parent.querySelectorAll(":scope > .fw-mm-item--branch.fw-mm-item--open").forEach((other) => {
          if (other === item) return;
          other.classList.remove("fw-mm-item--open");
          const otherBtn = other.querySelector(".fw-mm-trigger");
          const otherSub = other.querySelector(".fw-mm-submenu");
          if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
          if (otherSub) otherSub.hidden = true;
        });
      }
      item.classList.toggle("fw-mm-item--open", opening);
      btn.setAttribute("aria-expanded", String(opening));
      if (submenu) submenu.hidden = !opening;
    });
  });

  window.resetFaithWorksMobileSubmenus = resetMobileBranches;
})();

// ---- FAQ accordion ----
document.querySelectorAll('.faq-question').forEach((btn) => {
  btn.addEventListener('click', () => {
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    const answer   = document.getElementById(btn.getAttribute('aria-controls'));

    // Close all others
    document.querySelectorAll('.faq-question').forEach((otherBtn) => {
      const otherAnswer = document.getElementById(otherBtn.getAttribute('aria-controls'));
      otherBtn.setAttribute('aria-expanded', 'false');
      if (otherAnswer) {
        otherAnswer.setAttribute('aria-hidden', 'true');
        otherAnswer.setAttribute('inert', '');
      }
    });

    // Toggle clicked
    btn.setAttribute('aria-expanded', String(!expanded));
    if (answer) {
      answer.setAttribute('aria-hidden', String(expanded));
      if (expanded) { answer.setAttribute('inert', ''); } else { answer.removeAttribute('inert'); }
    }
  });
});

// ---- Hamburger mobile nav ----
const hamburgerBtn     = document.getElementById('hamburger-btn');
const mobileNav        = document.getElementById('mobile-nav');
const navOverlay       = document.getElementById('nav-overlay');
const mobileNavClose   = document.getElementById('mobile-nav-close');

function openMobileNav() {
  mobileNav.classList.add('is-open');
  navOverlay.classList.add('is-open');
  hamburgerBtn.classList.add('is-open');
  hamburgerBtn.setAttribute('aria-expanded', 'true');
  mobileNav.setAttribute('aria-hidden', 'false');
  mobileNav.removeAttribute('inert');
  document.body.style.overflow = 'hidden';
}

function closeMobileNav() {
  mobileNav.classList.remove('is-open');
  navOverlay.classList.remove('is-open');
  hamburgerBtn.classList.remove('is-open');
  hamburgerBtn.setAttribute('aria-expanded', 'false');
  mobileNav.setAttribute('aria-hidden', 'true');
  mobileNav.setAttribute('inert', '');
  document.body.style.overflow = '';
  if (typeof window.resetFaithWorksMobileSubmenus === "function") {
    window.resetFaithWorksMobileSubmenus();
  }
  document.querySelectorAll(".mobile-services-toggle.is-open").forEach((toggle) => {
    toggle.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    const sub = document.getElementById(toggle.getAttribute("aria-controls"));
    if (sub) sub.classList.remove("is-open");
  });
}

if (hamburgerBtn) {
  hamburgerBtn.addEventListener('click', () => {
    hamburgerBtn.classList.contains('is-open') ? closeMobileNav() : openMobileNav();
  });
}
if (mobileNavClose) mobileNavClose.addEventListener('click', closeMobileNav);
if (navOverlay)     navOverlay.addEventListener('click', closeMobileNav);

// Close mobile nav when a link is tapped
if (mobileNav) {
  mobileNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMobileNav);
  });
}

// Close mobile nav on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && mobileNav && mobileNav.classList.contains('is-open')) {
    closeMobileNav();
  }
});

// Mobile drawer sub-menus (Service Menu + Service Areas)
document.querySelectorAll(".mobile-services-toggle").forEach((toggle) => {
  const subId = toggle.getAttribute("aria-controls");
  const sub = subId ? document.getElementById(subId) : null;
  if (!sub) return;
  toggle.addEventListener("click", () => {
    const open = toggle.classList.toggle("is-open");
    sub.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });
});
// ---- Reviews carousel (GBP-backed via data/google-reviews.json) ----
(function initFaithWorksReviews() {
  const carousels = document.querySelectorAll("[data-fw-review-carousel]");
  if (!carousels.length) return;

  carousels.forEach((carousel) => {
    const track = carousel.querySelector("#fw-review-track") || carousel.querySelector(".fw-review-track");
    const prev = document.getElementById("fw-review-prev") || carousel.querySelector(".fw-review-btn:first-of-type");
    const next = document.getElementById("fw-review-next") || carousel.querySelector(".fw-review-btn:last-of-type");
    const showcase = carousel.closest(".fw-reviews-showcase");
    const dotsWrap = document.getElementById("fw-review-dots") || (showcase && showcase.querySelector(".fw-review-dots"));
    const summaryEl = document.getElementById("fw-review-summary");
    const starsEl = document.getElementById("fw-review-stars");
    const mapRatingEl = document.getElementById("fw-map-rating");
    const seedEl = showcase ? showcase.querySelector("#google-reviews-seed") : null;

    if (!track || !prev || !next || !dotsWrap || !showcase) return;

    let cards = [];
    let currentIndex = 0;
    let reviews = [];

    function escapeHtml(value) {
      return String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function getInitial(name) {
      const clean = String(name || "").trim();
      return clean ? clean.charAt(0).toUpperCase() : "?";
    }

    function formatStars(count) {
      const stars = Math.max(1, Math.min(5, Number(count) || 5));
      return "\u2605".repeat(stars);
    }

    function reviewCardMarkup(review) {
      const replyText = String(review.reply || "").trim();
      const replyBlock = replyText
        ? '<div class="fw-review-reply">' +
          '<p class="fw-review-reply__label">Response from Faith Works</p>' +
          '<p class="fw-review-reply__text">' +
          escapeHtml(replyText) +
          "</p>" +
          (review.replyDate
            ? '<div class="fw-review-reply__date">' + escapeHtml(review.replyDate) + "</div>"
            : "") +
          "</div>"
        : "";
      return (
        '<article class="fw-review-card">' +
        '<div class="fw-review-header">' +
        '<span class="fw-review-avatar" style="background:' +
        escapeHtml(review.avatarColor || "#c9a227") +
        ';" aria-hidden="true">' +
        escapeHtml(getInitial(review.name)) +
        "</span>" +
        "<div>" +
        '<p class="fw-review-name">' +
        escapeHtml(review.name) +
        "</p>" +
        '<div class="fw-review-sub">' +
        escapeHtml(review.meta || "Google review") +
        "</div>" +
        "</div>" +
        "</div>" +
        '<div class="fw-review-stars" role="img" aria-label="' +
        escapeHtml(String(Number(review.stars) || 5)) +
        ' stars">' +
        formatStars(review.stars) +
        "</div>" +
        '<p class="fw-review-text">' +
        escapeHtml(review.text || "") +
        "</p>" +
        replyBlock +
        '<div class="fw-review-date">' +
        escapeHtml(review.date || "") +
        "</div>" +
        "</article>"
      );
    }

    function applySummary(payload) {
      const ratingNum = Number(payload.ratingValue || 5);
      const rating = ratingNum.toFixed(1);
      const count = Number(payload.reviewCount || reviews.length || 0);
      const roundedStars = Math.max(1, Math.min(5, Math.round(ratingNum)));
      const label = count === 1 ? " review" : " reviews";
      if (summaryEl) summaryEl.textContent = rating + " \u00b7 " + count + label;
      if (starsEl) {
        starsEl.textContent = formatStars(roundedStars);
        starsEl.setAttribute("aria-label", rating + " out of 5 stars");
      }
      if (mapRatingEl) {
        mapRatingEl.textContent =
          formatStars(roundedStars) + " " + rating + " \u00b7 " + count + " Google review" + (count === 1 ? "" : "s");
        mapRatingEl.setAttribute(
          "aria-label",
          rating + " out of 5 stars, " + count + " Google reviews",
        );
      }
    }

    function carouselInnerWidth() {
      const viewport = carousel.querySelector(".fw-review-viewport");
      return viewport ? viewport.clientWidth : window.innerWidth;
    }

    function perView() {
      const w = carouselInnerWidth();
      if (w < 640) return 1;
      if (w < 960) return 2;
      return 3;
    }

    function pageCount() {
      return Math.max(1, Math.ceil(cards.length / perView()));
    }

    function maxIndex() {
      return Math.max(0, cards.length - perView());
    }

    function clearInlineCardSizes() {
      cards.forEach(function (card) {
        card.style.removeProperty("flex");
        card.style.removeProperty("width");
        card.style.removeProperty("max-width");
      });
    }

    function cardSpan() {
      if (!cards.length) return 0;
      const gap =
        parseFloat(window.getComputedStyle(track).columnGap || window.getComputedStyle(track).gap || "18") || 0;
      return cards[0].getBoundingClientRect().width + gap;
    }

    function updateButtons() {
      const singlePage = pageCount() <= 1 || cards.length === 0;
      prev.disabled = singlePage || currentIndex <= 0;
      next.disabled = singlePage || currentIndex >= maxIndex();
    }

    function update() {
      clearInlineCardSizes();
      currentIndex = Math.max(0, Math.min(currentIndex, maxIndex()));
      // Force layout so cardSpan reads CSS widths, not stale inline sizes
      void track.offsetWidth;
      track.style.transform = "translateX(" + -currentIndex * cardSpan() + "px)";
      const activePage = Math.floor(currentIndex / perView());
      Array.from(dotsWrap.children).forEach((dot, dotIndex) => {
        const isActive = dotIndex === activePage;
        dot.classList.toggle("is-active", isActive);
        if (isActive) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
      updateButtons();
    }

    function renderDots() {
      dotsWrap.innerHTML = "";
      for (let i = 0; i < pageCount(); i += 1) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "fw-review-dot" + (i === 0 ? " is-active" : "");
        dot.setAttribute("aria-label", "Go to review page " + (i + 1));
        if (i === 0) dot.setAttribute("aria-current", "true");
        dot.addEventListener("click", () => {
          currentIndex = i * perView();
          update();
        });
        dotsWrap.appendChild(dot);
      }
    }

    function renderReviews(payload) {
      reviews = Array.isArray(payload.reviews) ? payload.reviews.slice() : [];
      applySummary(payload);

      if (!reviews.length) {
        track.innerHTML =
          '<article class="fw-review-card"><p class="fw-review-text">Reviews will appear here once posted on Google.</p></article>';
      } else {
        track.innerHTML = reviews.map(reviewCardMarkup).join("");
      }

      cards = Array.from(track.querySelectorAll(".fw-review-card"));
      currentIndex = 0;
      renderDots();
      requestAnimationFrame(function () {
        requestAnimationFrame(update);
      });
    }

    function parseSeedPayload() {
      if (!seedEl) return null;
      try {
        return JSON.parse(seedEl.textContent || "{}");
      } catch (error) {
        console.warn("Google review seed parse failed:", error);
        return null;
      }
    }

    function reviewsFeedUrl() {
      const script = document.querySelector('script[src*="script.js"]');
      if (script && script.src) {
        return new URL("data/google-reviews.json", script.src).href;
      }
      return new URL("data/google-reviews.json", window.location.href).href;
    }

    async function loadReviews() {
      let payload = null;
      try {
        const response = await fetch(reviewsFeedUrl(), { cache: "no-store" });
        if (response.ok) payload = await response.json();
      } catch (error) {
        console.warn("Google review feed fetch failed, using seed data:", error);
      }

      if (!payload) payload = parseSeedPayload();
      if (!payload || !Array.isArray(payload.reviews)) {
        payload = { ratingValue: 5, reviewCount: 0, reviews: [] };
      }
      renderReviews(payload);
    }

    prev.addEventListener("click", () => {
      currentIndex -= perView();
      update();
    });
    next.addEventListener("click", () => {
      currentIndex += perView();
      update();
    });
    window.addEventListener("resize", () => {
      renderDots();
      update();
    });

    loadReviews();
  });
})();

// ---- Homepage hero panels + parallax ----
function initHeroPanels() {
  document.querySelectorAll(".hero-panels").forEach((panels) => {
    const hero = panels.closest(".hero");
    if (!hero || hero.dataset.panelsInit) return;
    hero.dataset.panelsInit = "1";
    requestAnimationFrame(() => hero.classList.add("hero-panels-ready"));
  });
}

(function initHomeHeroParallax() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const hero = document.querySelector("body.home-landing .hero");
  if (!hero) return;

  const layers = hero.querySelectorAll(".hero-panels, .hero-cutout-wrap, .hero-overlay");
  if (!layers.length) return;

  let ticking = false;

  function update() {
    ticking = false;
    const heroTop = hero.offsetTop;
    const heroHeight = hero.offsetHeight;
    const offset = Math.max(0, window.scrollY - heroTop);
    const shift = Math.min(offset * 0.4, heroHeight);

    layers.forEach((layer) => {
      layer.style.setProperty("--st-hero-shift", `${Math.round(shift)}px`);
    });
  }

  function queue() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  initHeroPanels();
  update();
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue, { passive: true });

  window.setTimeout(() => {
    hero.querySelectorAll(".hero-panel").forEach((panel) => {
      const opacity = window.getComputedStyle(panel).opacity;
      if (opacity === "0") {
        panel.style.opacity = "1";
        panel.style.transform = "none";
      }
    });
    const cutout = hero.querySelector(".hero-cutout");
    if (cutout && window.getComputedStyle(cutout).opacity === "0") {
      cutout.style.opacity = "1";
      cutout.style.transform = "none";
    }
  }, 1600);
})();

// ---- Homepage follow banner entrance ----
(function initHomeStripEntrance() {
  if (!document.body.classList.contains("home-landing")) return;

  const shell = document.querySelector(".hero-follow-banner__shell.strip-slide");
  if (!shell) return;

  const reveal = () => {
    shell.classList.add("is-visible");
  };

  if (prefersReducedMotion()) {
    reveal();
    return;
  }

  const start = () => window.setTimeout(reveal, 1700);
  const hero = document.querySelector(".hero");

  if (hero?.classList.contains("hero-panels-ready")) {
    start();
    return;
  }

  if (!hero) {
    start();
    return;
  }

  const observer = new MutationObserver(() => {
    if (!hero.classList.contains("hero-panels-ready")) return;
    observer.disconnect();
    start();
  });

  observer.observe(hero, { attributes: true, attributeFilter: ["class"] });
})();

// ---- Legacy single-image hero parallax ----
(function initHeroParallax() {
  const hero = document.querySelector(".hero");
  const bg = hero && hero.querySelector(".hero-bg__img, .hero-bg img");
  if (!hero || !bg) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let restTop = 0;
  let headerHeight = 0;
  let ticking = false;
  const rate = 0.45;

  function measureHeader() {
    const header = document.querySelector(".site-header");
    headerHeight = header ? header.offsetHeight : 0;
  }

  function update() {
    ticking = false;
    const rect = hero.getBoundingClientRect();
    if (window.scrollY < 2) {
      restTop = headerHeight || rect.top;
    }
    const shift = -(rect.top - restTop) * rate;
    bg.style.setProperty("--hero-shift", Math.round(shift) + "px");
  }

  function queue() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  function init() {
    measureHeader();
    requestAnimationFrame(queue);
  }

  window.addEventListener("load", init, { once: true });
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", () => {
    measureHeader();
    queue();
  }, { passive: true });
})();

// ---- Band parallax (process + scope) ----
(function initBandParallax() {
  const sections = document.querySelectorAll(".process-section--parallax, .scope-section--parallax");
  if (!sections.length) return;
  if (prefersReducedMotion()) return;

  let ticking = false;
  const state = new Map();

  function measureSection(section) {
    const overscanRatio = Number(section.dataset.parallaxOverscan) || 0.38;
    state.set(section, {
      bgImg: section.querySelector(".process-bg__img, .scope-bg__img"),
      rate: Number(section.dataset.parallaxRate) || 0.78,
      maxShift: section.offsetHeight * overscanRatio,
    });
  }

  function clampShift(shift, limit) {
    return Math.round(Math.max(-limit, Math.min(limit, shift)));
  }

  function update() {
    ticking = false;
    const anchor = window.innerHeight * 0.5;
    sections.forEach((section) => {
      const info = state.get(section);
      if (!info || !info.bgImg) return;
      const rect = section.getBoundingClientRect();
      const shift = -(rect.top - anchor) * info.rate;
      info.bgImg.style.setProperty("--fw-band-shift", clampShift(shift, info.maxShift) + "px");
    });
  }

  function queue() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  function init() {
    sections.forEach(measureSection);
    requestAnimationFrame(queue);
  }

  window.addEventListener("load", init, { once: true });
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", () => {
    sections.forEach(measureSection);
    queue();
  }, { passive: true });
})();

// 2026-10-31 + 2026-12-22: delegated click tracking for sms:, mailto:, and dynamically injected tel: CTAs
document.addEventListener("click", (e) => {
  const link = e.target && e.target.closest ? e.target.closest('a[href^="sms:"], a[href^="mailto:"], a[href^="tel:"]') : null;
  if (!link) return;
  const href = link.getAttribute("href") || "";
  if (href.startsWith("tel:")) {
    // Only fire here for dynamically injected links that were not in the initial DOM pass
    if (!link.dataset.fwDynamicTel) return;
    trackConversionEvent("phone_click", {
      event_category: "contact",
      event_label: href,
      link_text: link.textContent.trim().replace(/\s+/g, " "),
      cta_location: link.dataset.fwCtaLocation || "body",
      page_path: window.location.pathname,
    });
    return;
  }
  const kind = href.startsWith("sms:") ? "sms_click" : "email_click";
  trackConversionEvent(kind, {
    event_category: "contact",
    cta_location: link.dataset.fwCtaLocation || (link.closest(".fw-callbar") ? "sticky_bar" : link.closest(".fw-sp-hero-cta") ? "subpage_hero" : link.closest(".fw-scope-builder") ? "scope_builder" : "body"),
    page_path: window.location.pathname,
  });
});

// ---- Wave 1: Page-aware contextual SMS links ----
function fwBuildSmsUrl(bodyText) {
  return "sms:+18632721596?body=" + encodeURIComponent(bodyText);
}

function fwDetectPageContext() {
  const path = (window.location.pathname || "/").toLowerCase();
  const h1El = document.querySelector("h1");
  const h1 = h1El ? h1El.textContent.trim().replace(/\s+/g, " ") : "";
  if (/\/areas\/([a-z-]+)-fl\.html$/.test(path)) {
    const slug = path.match(/\/areas\/([a-z-]+)-fl\.html$/)[1];
    const city = slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    return {
      label: city + ", FL",
      smsBody: "Hi Tyler, I need a free estimate for a property in " + city + ", FL. Sending 3 photos now:",
    };
  }
  if (path.includes("code-enforcement")) {
    return { label: "Code Enforcement Lot Clearing", smsBody: "Hi Tyler, I have a city/county code enforcement notice and need lot clearing fast. City & deadline:" };
  }
  if (path.includes("pasture") || path.includes("ranchette")) {
    return { label: "Pasture & Ranchette Clearing", smsBody: "Hi Tyler, I need pasture / fence-line clearing or forestry mulching. City & acreage:" };
  }
  if (path.includes("pre-listing")) {
    return { label: "Pre-Listing Land Clearing", smsBody: "Hi Tyler, I am prepping a lot/property to list for sale and need brush clearing. City & target photo date:" };
  }
  if (path.includes("hoa-retention") || path.includes("pond-bank") || path.includes("pond-")) {
    return { label: "Pond Bank Clearing", smsBody: "Hi Tyler, I need mechanical pond bank or retention edge brush clearing (no chemical spraying). City & photos:" };
  }
  if (path.includes("site-prep")) {
    return { label: "Site Prep for Fence / Barn / Shed", smsBody: "Hi Tyler, I need site clearing & rough leveling for a fence, barn, or shed pad. City & photos:" };
  }
  if (path.includes("palmetto")) {
    return { label: "Palmetto & Invasive Brush Clearing", smsBody: "Hi Tyler, I have thick saw palmetto or invasive brush that needs mechanical clearing. City & approximate size:" };
  }
  if (path.includes("cost-central-florida")) {
    return { label: "Land Clearing Cost Estimate", smsBody: "Hi Tyler, I checked your Central FL cost guide and want a free photo estimate. City & scope:" };
  }
  if (path.includes("forestry-mulching")) {
    return { label: "Forestry Mulching", smsBody: "Hi Tyler, I need a free forestry mulching estimate. City, approximate size & photos:" };
  }
  if (path.includes("storm-debris")) {
    return { label: "Storm Debris Cleanup", smsBody: "Hi Tyler, I need storm debris / fallen limb cleanup. City & photos:" };
  }
  if (path.includes("land-clearing")) {
    return { label: "Land Clearing", smsBody: "Hi Tyler, I need a free land clearing estimate. City, lot size & photos:" };
  }
  if (h1 && path !== "/" && !path.endsWith("/index.html") && !path.endsWith("/contact.html")) {
    return { label: h1.slice(0, 60), smsBody: "Hi Tyler, I am looking at " + h1.slice(0, 60) + " and would like a free photo estimate. City:" };
  }
  return {
    label: "Outdoor Property Estimate",
    smsBody: "Hi Tyler, I need a free estimate for outdoor clearing/cleanup in Central FL. City & photos:",
  };
}

(function initContextualSmsLinks() {
  const ctx = fwDetectPageContext();
  const smsHref = fwBuildSmsUrl(ctx.smsBody);

  document.querySelectorAll(".fw-callbar__text").forEach((a) => {
    a.setAttribute("href", smsHref);
    a.dataset.fwCtaLocation = "sticky_bar";
  });

  document.querySelectorAll(".card-note a[href^='tel:'], .form-note a[href^='tel:']").forEach((a) => {
    const parentText = (a.parentElement && a.parentElement.textContent ? a.parentElement.textContent : "").toLowerCase();
    if (parentText.includes("text photos")) {
      a.setAttribute("href", smsHref);
      a.setAttribute("aria-label", "Text photos to (863) 272-1596");
      a.dataset.fwCtaLocation = "hero_card_sms";
    }
  });

  document.querySelectorAll("[data-fw-sms-cta]").forEach((a) => {
    if (!a.getAttribute("href") || a.getAttribute("href") === "sms:+18632721596") {
      a.setAttribute("href", smsHref);
    }
  });
})();

// ---- Wave 1: Subpage Above-the-Fold 3-Button Dark-Gold Action Bar ----
(function initSubpageHeroCta() {
  const path = (window.location.pathname || "/").toLowerCase();
  if (path === "/" || path.endsWith("/index.html") || /\/contact(\.html)?$/.test(path)) return;
  const heroContainer = document.querySelector(".sp-hero .container");
  if (!heroContainer || heroContainer.querySelector(".fw-sp-hero-cta")) return;

  const ctx = fwDetectPageContext();
  const smsHref = fwBuildSmsUrl(ctx.smsBody);
  const contactHref = path.includes("/areas/") || path.includes("/gallery/") ? "../contact.html" : "contact.html";
  const phoneSvg = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/></svg>';

  const hasProjectHeroBtns = Boolean(heroContainer.querySelector(".fw-project-hero-links"));
  const bar = document.createElement("div");
  bar.className = "fw-sp-hero-cta";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Direct estimate actions");
  bar.innerHTML =
    '<a class="fw-sp-hero-cta__btn fw-sp-hero-cta__btn--call" href="tel:+18632721596" data-fw-dynamic-tel="1" data-fw-cta-location="subpage_hero" aria-label="Call Tyler at (863) 272-1596">' +
      phoneSvg + '<span>Call (863) 272-1596</span></a>' +
    '<a class="fw-sp-hero-cta__btn fw-sp-hero-cta__btn--sms" href="' + smsHref.replace(/"/g, "&quot;") + '" data-fw-cta-location="subpage_hero" aria-label="Text 3 photos to (863) 272-1596"><span>Text 3 Photos</span></a>' +
    (hasProjectHeroBtns ? "" : '<a class="fw-sp-hero-cta__btn fw-sp-hero-cta__btn--est" href="' + contactHref + '"><span>Free Estimate</span></a>');

  let trust = heroContainer.querySelector(".fw-hero-trust");
  if (!trust) {
    trust = document.createElement("p");
    trust.className = "fw-hero-trust";
    trust.innerHTML =
      '<span class="fw-hero-trust__stars" aria-hidden="true">&#9733;&#9733;&#9733;&#9733;&#9733;</span> 5.0 Google rating &middot; 9 verified reviews &middot; Owner-operated in Auburndale, FL';
    heroContainer.appendChild(trust);
  }
  heroContainer.insertBefore(bar, trust);
})();

// ---- Wave 1: Interactive Project Scope & Photo-Quote Builder ----
(function initScopeBuilder() {
  const roots = document.querySelectorAll("[data-fw-scope-builder]");
  if (!roots.length) return;

  const SERVICES = [
    { id: "land-clearing", label: "Land Clearing", formVal: "Land Clearing", baseLow: 950, baseHigh: 2200, equip: "Kubota KX057-5 Excavator + Blue Diamond 42\" Brush Cutter / Grapple", photos: ["Wide shot from the road or gate showing full lot width", "Close-up of heaviest brush, palmetto, or saplings", "Access point showing gate width, slope, or power lines"] },
    { id: "forestry-mulching", label: "Forestry Mulching", formVal: "Forestry Mulching", baseLow: 1100, baseHigh: 2400, equip: "Kubota KX057-5 + Blue Diamond 42\" Brush Cutter / Mulching Head", photos: ["Wide view of the wooded or brush-choked area", "Trunk thickness reference (saplings vs. mature trees to keep)", "Entry path or trailer turnaround clearance"] },
    { id: "pond-bank", label: "Pond Bank Clearing", formVal: "Pond Bank Clearing", baseLow: 750, baseHigh: 1850, equip: "Kubota KX057-5 Reach Boom + Mechanical Brush Cutter (zero chemical spraying)", photos: ["Wide shoreline shot showing bank length and slope", "Close-up of overgrown reeds, brush, or woody bank growth", "Ground condition / firm access path along the top of bank"] },
    { id: "fence-line", label: "Fence Line Clearing", formVal: "Fence Line Clearing", baseLow: 650, baseHigh: 1550, equip: "Kubota Brush Cutter + Compact Tractor & Grapple", photos: ["Sightline down the fence corridor you want opened", "Any existing wire, posts, or survey stakes to protect", "Gate or entry path to the fence run"] },
    { id: "light-demo", label: "Light Demo / Driveway", formVal: "Light Demolition / Tear-Down", baseLow: 850, baseHigh: 2300, equip: "Kubota Excavator + Dump Trailer Haul-Off", photos: ["Full shot of shed, pad, or concrete driveway to remove", "Surrounding structures, utilities, or fences nearby", "Driveway / street clearance for dump trailer loading"] },
    { id: "storm-debris", label: "Storm Debris Cleanup", formVal: "Storm Debris Cleanup", baseLow: 550, baseHigh: 1650, equip: "Kubota Compact Tractor + Grapple + Dump / Flatbed Trailer", photos: ["Wide photo of fallen limbs, brush piles, or blocked drive", "Close-up of heaviest logs or root balls", "Roadside staging or haul-out path"] },
  ];

  const SIZES = [
    { id: "quarter", label: "Under 1/2 Acre", mult: 0.85 },
    { id: "one", label: "1/2 - 1 Acre", mult: 1.0 },
    { id: "two-five", label: "2 - 5 Acres", mult: 2.35 },
    { id: "five-plus", label: "5+ Acres / Linear Run", mult: 4.1 },
  ];

  const CONDITIONS = [
    { id: "light", label: "Light Brush / Tall Weeds", mult: 0.85, note: "Fast mechanical pass; low haul-off volume" },
    { id: "palmetto", label: "Thick Palmetto & Saplings", mult: 1.15, note: "Heavy mechanical mulching or root grubbing" },
    { id: "heavy", label: "Heavy Overgrowth / Debris", mult: 1.45, note: "Multi-pass clearing, stump/root work, or dump haul-off" },
  ];

  const CITIES = [
    "Auburndale, FL", "Lakeland, FL", "Winter Haven, FL", "Bartow, FL", "Haines City, FL",
    "Polk City, FL", "Davenport, FL", "Lake Wales, FL", "Clermont, FL", "Leesburg, FL",
    "Tavares, FL", "Ocoee, FL", "Orlando, FL", "Plant City, FL", "Kissimmee, FL",
    "Zephyrhills, FL", "Bushnell, FL", "Other Central FL City (within 70 mi)",
  ];

  function round50(n) {
    return Math.max(450, Math.round(n / 50) * 50);
  }

  function formatUsd(n) {
    return "$" + n.toLocaleString("en-US");
  }

  roots.forEach((root, idx) => {
    const defaultSvc = root.getAttribute("data-default-service") || "land-clearing";
    const defaultCity = root.getAttribute("data-default-city") || "Auburndale, FL";
    const state = {
      service: SERVICES.some((s) => s.id === defaultSvc) ? defaultSvc : "land-clearing",
      size: "one",
      condition: "palmetto",
      city: CITIES.includes(defaultCity) ? defaultCity : "Auburndale, FL",
    };

    const citySelectId = "fw-sb-city-" + idx;
    const isSubdir = /\/(areas|gallery)\//.test(window.location.pathname.toLowerCase());
    const contactUrl = isSubdir ? "../contact.html" : "contact.html";

    root.classList.add("fw-scope-builder");
    root.innerHTML =
      '<div class="fw-sb-grid">' +
        '<div class="fw-sb-controls">' +
          '<div>' +
            '<div class="fw-sb-step-label"><span class="fw-sb-step-num">1</span> Select Service Type</div>' +
            '<div class="fw-sb-chips" role="group" aria-label="Service type" data-sb-group="service">' +
              SERVICES.map((s) => '<button type="button" class="fw-sb-chip" data-sb-val="' + s.id + '" aria-pressed="' + (s.id === state.service ? "true" : "false") + '">' + s.label + '</button>').join("") +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div class="fw-sb-step-label"><span class="fw-sb-step-num">2</span> Approximate Area or Scope</div>' +
            '<div class="fw-sb-chips" role="group" aria-label="Property size" data-sb-group="size">' +
              SIZES.map((s) => '<button type="button" class="fw-sb-chip" data-sb-val="' + s.id + '" aria-pressed="' + (s.id === state.size ? "true" : "false") + '">' + s.label + '</button>').join("") +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div class="fw-sb-step-label"><span class="fw-sb-step-num">3</span> Ground &amp; Vegetation Density</div>' +
            '<div class="fw-sb-chips" role="group" aria-label="Ground density" data-sb-group="condition">' +
              CONDITIONS.map((c) => '<button type="button" class="fw-sb-chip" data-sb-val="' + c.id + '" aria-pressed="' + (c.id === state.condition ? "true" : "false") + '">' + c.label + '</button>').join("") +
            '</div>' +
          '</div>' +
          '<div class="fw-sb-city-row">' +
            '<label class="fw-sb-step-label" for="' + citySelectId + '"><span class="fw-sb-step-num">4</span> Property City (70-Mile Radius of Auburndale)</label>' +
            '<select id="' + citySelectId + '" class="fw-sb-city-select">' +
              CITIES.map((c) => '<option value="' + c + '"' + (c === state.city ? " selected" : "") + '>' + c + '</option>').join("") +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="fw-sb-output" aria-live="polite">' +
          '<div>' +
            '<p class="fw-sb-output__eyebrow">Central FL Planning Window (Non-Binding)</p>' +
            '<p class="fw-sb-output__range" data-sb-range></p>' +
            '<p class="fw-sb-output__disclaimer">Planning range only — final written quote confirmed by Tyler after reviewing your 3 photos, access width, and disposal preference.</p>' +
          '</div>' +
          '<div class="fw-sb-meta">' +
            '<div class="fw-sb-meta-row"><strong>Matched Fleet:</strong> <span data-sb-equip></span></div>' +
            '<div class="fw-sb-meta-row"><strong>Scope Note:</strong> <span data-sb-note></span></div>' +
          '</div>' +
          '<div>' +
            '<div class="fw-sb-step-label" style="margin-bottom:8px">Snap These 3 Photos for Fastest Quote</div>' +
            '<ul class="fw-sb-photos" data-sb-photos></ul>' +
          '</div>' +
          '<div class="fw-sb-actions">' +
            '<a class="btn btn-primary btn-full fw-sb-sms-btn" data-sb-sms href="sms:+18632721596" data-fw-cta-location="scope_builder">Text This Scope + 3 Photos to Tyler</a>' +
            '<div class="fw-sb-btn-row">' +
              '<a class="btn btn-ghost" href="tel:+18632721596" data-fw-dynamic-tel="1" data-fw-cta-location="scope_builder" data-sb-call>Call (863) 272-1596</a>' +
              '<button type="button" class="btn btn-ghost" data-sb-prefill>Pre-Fill Quote Form</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const rangeEl = root.querySelector("[data-sb-range]");
    const equipEl = root.querySelector("[data-sb-equip]");
    const noteEl = root.querySelector("[data-sb-note]");
    const photosEl = root.querySelector("[data-sb-photos]");
    const smsEl = root.querySelector("[data-sb-sms]");
    const callEl = root.querySelector("[data-sb-call]");
    const prefillBtn = root.querySelector("[data-sb-prefill]");
    const citySelect = root.querySelector("#" + citySelectId);

    function currentSummaryText() {
      const svc = SERVICES.find((s) => s.id === state.service) || SERVICES[0];
      const sz = SIZES.find((s) => s.id === state.size) || SIZES[1];
      const cond = CONDITIONS.find((c) => c.id === state.condition) || CONDITIONS[1];
      return {
        svc, sz, cond,
        text: "Hi Tyler, I need a free estimate for " + svc.label + " in " + state.city + " (" + sz.label + ", " + cond.label + "). Sending 3 photos next:",
      };
    }

    function render() {
      const info = currentSummaryText();
      const low = round50(info.svc.baseLow * info.sz.mult * info.cond.mult);
      const high = round50(info.svc.baseHigh * info.sz.mult * info.cond.mult);
      rangeEl.textContent = formatUsd(low) + " – " + formatUsd(high) + (state.size === "five-plus" ? "+" : "");
      equipEl.textContent = info.svc.equip;
      noteEl.textContent = info.cond.note + " (" + state.city + ").";
      photosEl.innerHTML = info.svc.photos.map((p) => "<li>" + p + "</li>").join("");
      smsEl.setAttribute("href", fwBuildSmsUrl(info.text));
    }

    root.querySelectorAll(".fw-sb-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        const group = btn.parentElement.getAttribute("data-sb-group");
        const val = btn.getAttribute("data-sb-val");
        if (!group || !val) return;
        state[group] = val;
        btn.parentElement.querySelectorAll(".fw-sb-chip").forEach((b) => {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        render();
        trackConversionEvent("scope_builder_interact", {
          event_category: "scope_builder",
          sb_field: group,
          sb_value: val,
          sb_city: state.city,
        });
      });
    });

    citySelect.addEventListener("change", () => {
      state.city = citySelect.value;
      render();
      trackConversionEvent("scope_builder_interact", {
        event_category: "scope_builder",
        sb_field: "city",
        sb_value: state.city,
      });
    });

    smsEl.addEventListener("click", () => {
      trackConversionEvent("scope_builder_sms", {
        event_category: "scope_builder",
        sb_service: state.service,
        sb_size: state.size,
        sb_city: state.city,
      });
    });

    callEl.addEventListener("click", () => {
      trackConversionEvent("scope_builder_call", {
        event_category: "scope_builder",
        sb_service: state.service,
        sb_city: state.city,
      });
    });

    prefillBtn.addEventListener("click", () => {
      const info = currentSummaryText();
      trackConversionEvent("scope_builder_prefill", {
        event_category: "scope_builder",
        sb_service: state.service,
        sb_city: state.city,
      });
      const localForm = document.querySelector("#hero-contact-form, #contact-form, form.contact-form");
      if (localForm) {
        const svcSelect = localForm.querySelector('select[name="service"]');
        if (svcSelect) {
          Array.from(svcSelect.options).forEach((opt) => {
            if (opt.text.toLowerCase().includes(info.svc.formVal.toLowerCase().split(" ")[0])) {
              svcSelect.value = opt.value || opt.text;
            }
          });
        }
        const msg = localForm.querySelector('textarea[name="message"]');
        if (msg) {
          msg.value = info.svc.label + " in " + state.city + " — approx. " + info.sz.label + ", " + info.cond.label + ".";
        }
        localForm.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
        const nameInput = localForm.querySelector('input[name="name"]');
        if (nameInput) nameInput.focus({ preventScroll: true });
      } else {
        try {
          sessionStorage.setItem("fw_prefill_scope_v1", JSON.stringify({
            service: info.svc.formVal,
            message: info.svc.label + " in " + state.city + " — approx. " + info.sz.label + ", " + info.cond.label + ".",
          }));
        } catch (_) {}
        window.location.href = contactUrl + "#contact-form";
      }
    });

    render();
  });

  // Auto-apply stored scope builder prefill on /contact.html
  try {
    const saved = sessionStorage.getItem("fw_prefill_scope_v1");
    if (saved) {
      const form = document.querySelector("#contact-form");
      if (form) {
        const data = JSON.parse(saved);
        const svcSelect = form.querySelector('select[name="service"]');
        const msg = form.querySelector('textarea[name="message"]');
        if (svcSelect && data.service) {
          Array.from(svcSelect.options).forEach((opt) => {
            if (opt.text.toLowerCase() === data.service.toLowerCase()) svcSelect.value = opt.value || opt.text;
          });
        }
        if (msg && data.message && !msg.value) msg.value = data.message;
        sessionStorage.removeItem("fw_prefill_scope_v1");
      }
    }
  } catch (_) {}
})();

// ---- Wave 1: Post-attribution URL parameter hygiene (strips Google/social click bloat) ----
(function initParamHygiene() {
  if (!window.history || typeof window.history.replaceState !== "function") return;
  const STRIP_KEYS = ["rwg_token", "gsas", "ahbb", "fbclid", "gclid"];
  window.setTimeout(() => {
    try {
      const url = new URL(window.location.href);
      let changed = false;
      STRIP_KEYS.forEach((k) => {
        if (url.searchParams.has(k)) {
          url.searchParams.delete(k);
          changed = true;
        }
      });
      if (changed) {
        const clean = url.pathname + (url.searchParams.toString() ? "?" + url.searchParams.toString() : "") + url.hash;
        window.history.replaceState(null, "", clean);
      }
    } catch (_) {}
  }, 1500);
})();


// ---- Privacy-first YouTube click-to-load facade (zero third-party iframe ARIA errors on initial load) ----
(function initVideoFacades() {
  document.querySelectorAll(".fw-video-facade[data-youtube-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = (btn.getAttribute("data-youtube-id") || "").replace(/[^A-Za-z0-9_-]/g, "");
      if (!id) return;
      const title = btn.getAttribute("data-youtube-title") || "Project video";
      const iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
      iframe.title = title;
      iframe.width = "1280";
      iframe.height = "720";
      iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      const host = btn.parentElement;
      if (!host) return;
      host.replaceChildren(iframe);
      iframe.focus();
    }, { once: true });
  });
})();
