/* =========================================================
   Светлана Паленова — interactions
   ========================================================= */

document.documentElement.classList.add("js");

const qs = (selector, scope = document) => scope.querySelector(selector);
const qsa = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function getPortfolioWorks() {
  const works = [];
  const sberOpener = qs("[data-sber-open]");
  if (sberOpener) works.push({ key: "sber", opener: sberOpener });

  const packagingOpener =
    qs("#works-packaging .packaging-item:not(.is-peek) img") || qs("#works-packaging img");
  if (packagingOpener) works.push({ key: "packaging", opener: packagingOpener });

  const printOpener = qs("#works-print img");
  if (printOpener) works.push({ key: "print", opener: printOpener });

  const webOpener =
    qs("#works-digital .packaging-item:not(.is-peek) img") || qs("#works-digital img");
  if (webOpener) works.push({ key: "web", opener: webOpener });

  qsa("#works-infographics .project-card")
    .filter((card) => !card.hidden)
    .forEach((card) => {
      const opener = qs("img", card);
      if (opener) works.push({ key: card, opener });
    });

  return works;
}

function getNextWork(currentKey) {
  const works = getPortfolioWorks();
  if (!works.length) return null;
  const index = works.findIndex((work) => work.key === currentKey);
  return works[(index + 1 + works.length) % works.length] || works[0];
}

function getPreviousWork(currentKey) {
  const works = getPortfolioWorks();
  if (!works.length) return null;
  const index = works.findIndex((work) => work.key === currentKey);
  if (index < 0) return works[works.length - 1];
  return works[(index - 1 + works.length) % works.length] || works[works.length - 1];
}

function syncModalBodyState() {
  const lightbox = qs("#lightbox");
  const sberDialog = qs("#sber-dialog");
  const anyOpen = Boolean(lightbox?.open || sberDialog?.open);
  document.body.classList.toggle("lightbox-open", anyOpen);
}

/* ---------------------------------------------------------
   Header, scroll progress, active navigation
   --------------------------------------------------------- */

const header = qs("[data-header]");
const progressBar = qs(".scroll-progress span");
const navLinks = qsa("[data-nav-link]");
const heroSection = qs(".hero");

function updateScrollUI() {
  const scrollY = window.scrollY;
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const solidHeaderAt = heroSection ? Math.max(48, heroSection.offsetHeight - 120) : 48;

  header?.classList.toggle("is-scrolled", scrollY > solidHeaderAt);

  if (progressBar) {
    progressBar.style.width = scrollable > 0 ? `${(scrollY / scrollable) * 100}%` : "0%";
  }

  let currentHash = "";
  navLinks.forEach((link) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (target && target.getBoundingClientRect().top <= window.innerHeight * 0.34) {
      currentHash = link.getAttribute("href");
    }
  });

  if (
    scrollable > 0 &&
    scrollY >= scrollable - 2 &&
    navLinks.some((link) => link.getAttribute("href") === "#contact")
  ) {
    currentHash = "#contact";
  }

  navLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === currentHash;
    link.classList.toggle("is-active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

let scrollTicking = false;
window.addEventListener(
  "scroll",
  () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      updateScrollUI();
      scrollTicking = false;
    });
  },
  { passive: true }
);

updateScrollUI();
window.addEventListener("resize", updateScrollUI);

/* ---------------------------------------------------------
   Mobile menu
   --------------------------------------------------------- */

const menuToggle = qs(".menu-toggle");
const mobileMenu = qs("#mobile-menu");
const mobileMenuLinks = qsa(".mobile-nav a");
const menuPageRegions = qsa("main, .site-footer");

function setMenu(open, { restoreFocus = true } = {}) {
  if (!mobileMenu || !menuToggle) return;

  document.body.classList.toggle("menu-open", open);
  mobileMenu.classList.toggle("is-open", open);
  mobileMenu.setAttribute("aria-hidden", String(!open));
  mobileMenu.inert = !open;
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  menuPageRegions.forEach((region) => {
    region.inert = open;
  });

  if (open) {
    mobileMenuLinks[0]?.focus({ preventScroll: true });
  } else if (restoreFocus) {
    menuToggle.focus({ preventScroll: true });
  }
}

menuToggle?.addEventListener("click", () => {
  setMenu(!document.body.classList.contains("menu-open"));
});

mobileMenuLinks.forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.body.classList.contains("menu-open")) {
    setMenu(false);
  }
});

window.matchMedia("(min-width: 981px)").addEventListener("change", (event) => {
  if (event.matches && document.body.classList.contains("menu-open")) {
    setMenu(false);
  }
});

/* ---------------------------------------------------------
   Reveal on scroll
   --------------------------------------------------------- */

const revealElements = qsa("[data-reveal], [data-hero-reveal]");

// The first screen must never wait for an observer to become visible.
qsa("[data-hero-reveal]").forEach((element) => element.classList.add("is-visible"));

if ("IntersectionObserver" in window && !reduceMotion) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -5% 0px" }
  );

  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add("is-visible"));
}

/* ---------------------------------------------------------
   Inline project carousels
   --------------------------------------------------------- */

function initCarousel(carousel) {
  const track = qs(".carousel-track", carousel);
  const viewport = qs(".carousel-viewport", carousel);
  const slides = qsa(".carousel-slide", carousel);
  const prevButton = qs(".carousel-arrow--prev", carousel);
  const nextButton = qs(".carousel-arrow--next", carousel);
  const currentLabel = qs("[data-carousel-current]", carousel);
  const footer = qs(".carousel-footer", carousel);
  const treeCounter = carousel.hasAttribute("data-carousel-tree");
  const wraps = Boolean(carousel.closest("#works-infographics"));

  if (!track || !viewport || slides.length < 2) return;

  let activeIndex = 0;
  let ticking = false;
  let thumbButtons = [];
  let animationFrame = null;

  if (footer) {
    const thumbnails = document.createElement("div");
    thumbnails.className = "carousel-thumbs";
    thumbnails.setAttribute("aria-label", "Слайды проекта");

    slides.forEach((slide, slideIndex) => {
      const slideImage = qs("img", slide);
      if (!slideImage) return;

      const thumb = document.createElement("button");
      thumb.type = "button";
      thumb.className = "carousel-thumb";
      thumb.setAttribute("aria-label", `Показать слайд ${slideIndex + 1}: ${slideImage.alt}`);
      thumb.setAttribute("aria-pressed", "false");

      const thumbnail = document.createElement("img");
      thumbnail.src = slideImage.getAttribute("src");
      thumbnail.alt = "";
      thumbnail.loading = "lazy";
      thumbnail.decoding = "async";
      thumb.append(thumbnail);
      thumb.addEventListener("click", () => goTo(slideIndex));
      thumbnails.append(thumb);
    });

    footer.append(thumbnails);
    thumbButtons = qsa(".carousel-thumb", thumbnails);
  }

  function updateUI(index, { scrollThumb = false } = {}) {
    activeIndex = wraps
      ? ((index % slides.length) + slides.length) % slides.length
      : Math.max(0, Math.min(slides.length - 1, index));

    if (currentLabel) {
      currentLabel.textContent = treeCounter ? "🎄🎄🎄" : String(activeIndex + 1);
    }

    thumbButtons.forEach((thumb, thumbIndex) => {
      const isActive = thumbIndex === activeIndex;
      thumb.classList.toggle("is-active", isActive);
      thumb.setAttribute("aria-pressed", String(isActive));
    });

    if (prevButton) prevButton.disabled = wraps ? false : activeIndex === 0;
    if (nextButton) nextButton.disabled = wraps ? false : activeIndex === slides.length - 1;

    if (scrollThumb) {
      thumbButtons[activeIndex]?.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }
  }

  function cancelTrackAnimation() {
    if (animationFrame) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    track.style.scrollSnapType = "";
  }

  function animateTrackTo(target) {
    cancelAnimationFrame(animationFrame);
    const start = track.scrollLeft;
    const distance = target - start;

    if (reduceMotion || Math.abs(distance) < 1) {
      track.scrollLeft = target;
      animationFrame = null;
      track.style.scrollSnapType = "";
      return;
    }

    track.style.scrollSnapType = "none";
    const duration = 720;
    const startedAt = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      track.scrollLeft = start + distance * eased;

      if (progress < 1) {
        animationFrame = requestAnimationFrame(step);
      } else {
        track.scrollLeft = target;
        animationFrame = null;
        track.style.scrollSnapType = "";
      }
    }

    animationFrame = requestAnimationFrame(step);
  }

  function getSlideScrollTarget(index) {
    const slide = slides[index];
    return slide.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
  }

  function goTo(index, { instant = false } = {}) {
    const nextIndex = wraps
      ? ((index % slides.length) + slides.length) % slides.length
      : Math.max(0, Math.min(slides.length - 1, index));
    updateUI(nextIndex, { scrollThumb: true });

    if (instant) {
      cancelTrackAnimation();
      track.style.scrollSnapType = "none";
      track.scrollLeft = getSlideScrollTarget(nextIndex);
      requestAnimationFrame(() => {
        track.style.scrollSnapType = "";
      });
      return;
    }

    animateTrackTo(getSlideScrollTarget(nextIndex));
  }

  prevButton?.addEventListener("click", () => goTo(activeIndex - 1));
  nextButton?.addEventListener("click", () => goTo(activeIndex + 1));
  track.addEventListener("pointerdown", cancelTrackAnimation);
  track.addEventListener("wheel", cancelTrackAnimation, { passive: true });

  track.addEventListener(
    "scroll",
    () => {
      if (ticking || animationFrame) return;
      ticking = true;
      requestAnimationFrame(() => {
        const slideWidth = track.clientWidth || 1;
        updateUI(Math.round(track.scrollLeft / slideWidth));
        ticking = false;
      });
    },
    { passive: true }
  );

  viewport.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(activeIndex + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(activeIndex - 1);
    }
  });

  // Hover-scroll: move the mouse right for the next slide, left for the previous one.
  if (carousel.closest("#works-infographics") && slides.length > 1) {
    let lastPointerX = null;
    let accumulatedX = 0;
    const stepDistance = 60;

    carousel.addEventListener("pointerenter", (event) => {
      lastPointerX = event.clientX;
      accumulatedX = 0;
    });

    carousel.addEventListener("pointermove", (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      if (lastPointerX === null) {
        lastPointerX = event.clientX;
        return;
      }

      accumulatedX += event.clientX - lastPointerX;
      lastPointerX = event.clientX;

      const requestedSteps = Math.trunc(accumulatedX / stepDistance);
      if (requestedSteps === 0) return;

      const direction = Math.sign(requestedSteps);
      const stepCount = Math.abs(requestedSteps);
      const available = wraps
        ? stepCount
        : direction > 0
          ? slides.length - 1 - activeIndex
          : activeIndex;
      const applied = Math.min(stepCount, available);

      for (let step = 0; step < applied; step += 1) {
        goTo(activeIndex + direction, { instant: true });
      }

      accumulatedX -= direction * stepCount * stepDistance;
    });

    carousel.addEventListener("pointerleave", () => {
      lastPointerX = null;
      accumulatedX = 0;
    });
  }

  updateUI(0);
}

qsa("[data-carousel]").forEach((carousel) => {
  if (carousel.closest("[data-infographic-extra]")) return;
  initCarousel(carousel);
});

const infographicsMore = qs("[data-infographics-more]");
if (infographicsMore) {
  infographicsMore.addEventListener("click", () => {
    const extras = qsa("[data-infographic-extra]");
    extras.forEach((card) => {
      card.hidden = false;
      qsa("[data-carousel]", card).forEach(initCarousel);
    });
    const fade = qs(".infographics-fade");
    if (fade) fade.hidden = true;
    infographicsMore.hidden = true;
    infographicsMore.setAttribute("aria-expanded", "true");
  });
}

/* ---------------------------------------------------------
   Packaging showcase
   --------------------------------------------------------- */

function initPackaging(showcase) {
  const viewport = qs(".packaging-viewport", showcase);
  const track = qs(".packaging-track", showcase);
  const prevButton = qs(".packaging-arrow--prev", showcase);
  const nextButton = qs(".packaging-arrow--next", showcase);
  const originals = qsa(".packaging-item", track);

  if (!viewport || !track || originals.length < 2) return;

  const originalCount = originals.length;
  const copies = 3;
  let peek = 0.35;
  const animationDuration = 680;
  const isRiver = showcase.classList.contains("river-showcase");
  let activeIndex = originalCount + (isRiver ? 3 : 1);
  let visibleCount = 3;
  let itemWidth = 0;
  let gap = 22;
  let animating = false;
  let dragging = false;
  let dragPointer = null;
  let dragStartX = 0;
  let dragStartIndex = 0;
  let dragOffset = 0;
  let dragMoved = false;
  let settleTimer = null;

  track.replaceChildren();
  for (let copy = 0; copy < copies; copy += 1) {
    originals.forEach((item) => {
      track.append(item.cloneNode(true));
    });
  }
  const items = qsa(".packaging-item", track);

  function measure() {
    const viewportWidth = viewport.clientWidth;
    const styles = getComputedStyle(track);
    gap = parseFloat(styles.columnGap || styles.gap) || 22;
    const compact = viewportWidth <= 760;
    visibleCount = compact ? 1 : viewportWidth < 900 ? 2 : 3;
    peek = compact ? 0.03 : 0.35;
    itemWidth = (viewportWidth - (visibleCount + 1) * gap) / (visibleCount + 2 * peek);
    items.forEach((item) => {
      item.style.width = `${itemWidth}px`;
    });
  }

  function render(animate, extraOffset = 0) {
    const viewportWidth = viewport.clientWidth;
    const step = itemWidth + gap;
    const groupWidth = visibleCount * itemWidth + (visibleCount - 1) * gap;
    const offset = viewportWidth / 2 - (activeIndex * step + groupWidth / 2);

    track.style.transition =
      animate && !reduceMotion
        ? `transform ${animationDuration}ms cubic-bezier(0.22, 1, 0.36, 1)`
        : "none";
    track.style.transform = `translate3d(${offset + extraOffset}px, 0, 0)`;

    items.forEach((item, index) => {
      const isCurrent = index >= activeIndex && index < activeIndex + visibleCount;
      const isPeek = index === activeIndex - 1 || index === activeIndex + visibleCount;
      const centerIndex = activeIndex + Math.floor(visibleCount / 2);
      const isCenter = index === centerIndex;
      const isNeighbor = isCurrent && !isCenter;
      item.classList.toggle("is-current", isCurrent);
      item.classList.toggle("is-peek", isPeek);
      item.classList.toggle("is-center", isCenter);
      item.classList.toggle("is-neighbor", isNeighbor);
      item.classList.toggle("is-hidden", !isCurrent && !isPeek);
    });
  }

  function normalize() {
    if (activeIndex >= originalCount * 2) activeIndex -= originalCount;
    else if (activeIndex < originalCount) activeIndex += originalCount;
  }

  function finishMove() {
    if (!animating) return;
    animating = false;
    clearTimeout(settleTimer);
    normalize();
    render(false);
  }

  function move(direction) {
    if (animating) return;
    animating = true;
    activeIndex += direction;
    render(true);

    if (reduceMotion) {
      finishMove();
      return;
    }

    settleTimer = setTimeout(finishMove, animationDuration + 60);
  }

  prevButton?.addEventListener("click", () => move(-1));
  nextButton?.addEventListener("click", () => move(1));

  viewport.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    }
  });

  viewport.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest(".packaging-arrow")) return;
    if (animating) finishMove();
    dragging = true;
    dragMoved = false;
    dragPointer = event.pointerId;
    dragStartX = event.clientX;
    dragStartIndex = activeIndex;
    dragOffset = 0;
  });

  viewport.addEventListener("pointermove", (event) => {
    if (!dragging || event.pointerId !== dragPointer) return;
    const distance = event.clientX - dragStartX;
    if (!dragMoved && Math.abs(distance) < 6) return;

    if (!dragMoved) {
      dragMoved = true;
      viewport.classList.add("is-dragging");
      try {
        viewport.setPointerCapture?.(event.pointerId);
      } catch {}
    }

    dragOffset = distance;
    render(false, dragOffset);
  });

  function endDrag(event) {
    if (!dragging || (event && event.pointerId !== dragPointer)) return;
    const pointerId = dragPointer;
    const distance = dragOffset;

    dragging = false;
    dragPointer = null;
    dragOffset = 0;
    viewport.classList.remove("is-dragging");
    if (pointerId !== null) {
      try {
        viewport.releasePointerCapture(pointerId);
      } catch {}
    }

    if (!dragMoved) return;
    dragMoved = false;

    const step = itemWidth + gap;
    let nextIndex = dragStartIndex - Math.round(distance / step);
    nextIndex = Math.max(0, Math.min(items.length - visibleCount, nextIndex));
    activeIndex = nextIndex;
    animating = true;
    render(true);

    if (reduceMotion) {
      finishMove();
      return;
    }
    settleTimer = setTimeout(finishMove, animationDuration + 60);
  }

  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", (event) => {
    if (!dragging || event.pointerId !== dragPointer) return;
    dragging = false;
    dragMoved = false;
    dragPointer = null;
    dragOffset = 0;
    viewport.classList.remove("is-dragging");
    render(false);
  });

  window.addEventListener("resize", () => {
    measure();
    render(false);
  });

  measure();
  render(false);
}

qsa("[data-packaging]").forEach(initPackaging);

/* ---------------------------------------------------------
   Gallery lightbox
   --------------------------------------------------------- */

function initLightbox() {
  const dialog = qs("#lightbox");
  if (!dialog) return;

  const imageElement = qs(".lightbox-image", dialog);
  const thumbnailsElement = qs(".lightbox-thumbs", dialog);
  const counterElement = qs(".lightbox-counter", dialog);
  const prevButton = qs(".lightbox-arrow--prev", dialog);
  const nextButton = qs(".lightbox-arrow--next", dialog);
  const closeButton = qs(".lightbox-close", dialog);
  const nextWorkButton = qs(".lightbox-next-work", dialog);
  const prevWorkButton = qs(".lightbox-prev-work", dialog);

  if (!imageElement || !thumbnailsElement) return;

  let group = [];
  let activeIndex = 0;
  let thumbnailButtons = [];
  let suppressClick = false;
  let pointerStart = null;
  let currentWorkKey = null;
  let workSwitchTimer = null;

  function uniqueImages(images) {
    const seen = new Set();
    return images.filter((image) => {
      const source = image.getAttribute("src");
      if (!source || seen.has(source)) return false;
      seen.add(source);
      return true;
    });
  }

  function collectImages(clickedImage) {
    const packaging = clickedImage.closest(".packaging-showcase");
    if (packaging) return uniqueImages(qsa("img", packaging));

    const printSection = clickedImage.closest("#works-print");
    if (printSection) return uniqueImages(qsa("img", printSection));

    const storiesSection = clickedImage.closest("#works-stories");
    if (storiesSection) return uniqueImages(qsa("img", storiesSection));

    const card = clickedImage.closest(".project-card");
    if (card) {
      const slides = qsa(".carousel-slide img", card);
      if (slides.length) return uniqueImages(slides);
      return uniqueImages(qsa("img", card));
    }

    if (clickedImage.closest(".case-page-gallery, .case-page-cover")) {
      return uniqueImages(qsa(".case-page-slides img"));
    }

    return [clickedImage];
  }

  function getWorkKey(image) {
    if (image.closest("#works-packaging")) return "packaging";
    if (image.closest("#works-print")) return "print";
    if (image.closest("#works-digital")) return "web";
    const card = image.closest("#works-infographics .project-card");
    if (card) return card;
    return null;
  }

  function renderLightbox() {
    const image = group[activeIndex];
    if (!image) return;

    imageElement.src = image.currentSrc || image.src;
    imageElement.alt = image.alt || "";
    counterElement.textContent = `${activeIndex + 1} / ${group.length}`;

    thumbnailButtons.forEach((button, index) => {
      const isActive = index === activeIndex;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    const hasMany = group.length > 1;
    if (prevButton) {
      prevButton.hidden = !hasMany;
      prevButton.disabled = activeIndex === 0;
    }
    if (nextButton) {
      nextButton.hidden = !hasMany;
      nextButton.disabled = activeIndex === group.length - 1;
    }

    thumbnailButtons[activeIndex]?.scrollIntoView({
      block: "nearest",
      inline: "center",
    });
  }

  function loadGroup(image) {
    group = collectImages(image);
    if (!group.length) return false;
    currentWorkKey = getWorkKey(image);
    const clickedSource = image.getAttribute("src");
    activeIndex = Math.max(
      0,
      group.findIndex((item) => item.getAttribute("src") === clickedSource)
    );

    thumbnailsElement.replaceChildren();
    thumbnailButtons = group.map((item, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "lightbox-thumb";
      button.setAttribute("aria-label", `Показать изображение ${index + 1} из ${group.length}`);
      button.setAttribute("aria-pressed", "false");

      const thumbnail = document.createElement("img");
      thumbnail.src = item.getAttribute("src");
      thumbnail.alt = "";
      thumbnail.loading = "lazy";
      thumbnail.decoding = "async";
      button.append(thumbnail);
      button.addEventListener("click", () => {
        activeIndex = index;
        renderLightbox();
      });
      thumbnailsElement.append(button);
      return button;
    });

    return true;
  }

  function openLightbox(image) {
    if (!loadGroup(image)) return;
    if (!dialog.open) dialog.showModal();
    syncModalBodyState();
    renderLightbox();
  }

  function closeLightbox() {
    window.clearTimeout(workSwitchTimer);
    dialog.classList.remove("is-switching");
    if (dialog.open) dialog.close();
    syncModalBodyState();
  }

  function switchToWork(work) {
    if (!work?.opener) return;

    if (work.key === "sber") {
      work.opener.click();
      closeLightbox();
      return;
    }

    dialog.classList.add("is-switching");
    window.clearTimeout(workSwitchTimer);
    workSwitchTimer = window.setTimeout(() => {
      const loaded = loadGroup(work.opener);
      dialog.classList.remove("is-switching");
      if (loaded) renderLightbox();
    }, 150);
  }

  function openAdjacentWork(direction) {
    const work =
      direction > 0 ? getNextWork(currentWorkKey) : getPreviousWork(currentWorkKey);
    switchToWork(work);
  }

  function stepLightbox(direction) {
    if (group.length < 2) return;
    activeIndex = Math.max(0, Math.min(group.length - 1, activeIndex + direction));
    renderLightbox();
  }

  closeButton?.addEventListener("click", closeLightbox);
  prevButton?.addEventListener("click", () => stepLightbox(-1));
  nextButton?.addEventListener("click", () => stepLightbox(1));
  nextWorkButton?.addEventListener("click", () => openAdjacentWork(1));
  prevWorkButton?.addEventListener("click", () => openAdjacentWork(-1));

  dialog.addEventListener("close", () => {
    syncModalBodyState();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeLightbox();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepLightbox(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stepLightbox(1);
    }
  });

  document.addEventListener(
    "pointerdown",
    (event) => {
      pointerStart = { x: event.clientX, y: event.clientY };
      suppressClick = false;
    },
    true
  );

  document.addEventListener(
    "pointerup",
    (event) => {
      if (!pointerStart) return;
      const distance = Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y);
      if (distance > 12) suppressClick = true;
      pointerStart = null;
    },
    true
  );

  document.addEventListener(
    "click",
    (event) => {
      if (suppressClick) {
        suppressClick = false;
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const packagingMedia = target.closest(".packaging-media");
      if (packagingMedia && packagingMedia.closest(".packaging-showcase")) {
        const image = qs("img", packagingMedia);
        if (image) openLightbox(image);
        return;
      }

      const image = target.closest("img");
      if (!image) return;
      if (image.closest(".lightbox, .carousel-footer, .featured-media")) return;
      if (!image.closest("#work, .case-page-gallery, .case-page-cover")) return;

      openLightbox(image);
    },
    true
  );
}

initLightbox();

/* ---------------------------------------------------------
   SberHealth presentation dialog
   --------------------------------------------------------- */

function initSberDialog() {
  const dialog = qs("#sber-dialog");
  if (!dialog) return;

  const openers = qsa("[data-sber-open]");
  const closeButton = qs(".sber-dialog-close", dialog);
  const stage = qs(".sber-stage", dialog);
  const track = qs(".sber-track", dialog);
  const slides = qsa(".sber-slide", dialog);
  const prevButton = qs(".sber-arrow--prev", dialog);
  const nextButton = qs(".sber-arrow--next", dialog);
  const counter = qs(".sber-counter", dialog);
  const thumbs = qs(".sber-thumbs", dialog);
  const nextWorkButton = qs(".sber-next-work", dialog);
  const prevWorkButton = qs(".sber-prev-work", dialog);
  let activeIndex = 0;
  let thumbnailButtons = [];

  if (!track || slides.length < 2) return;

  if (thumbs) {
    slides.forEach((slide, index) => {
      const slideImage = qs("img", slide);
      if (!slideImage) return;

      const thumb = document.createElement("button");
      thumb.type = "button";
      thumb.className = "lightbox-thumb";
      thumb.setAttribute("aria-label", `Показать слайд ${index + 1}`);
      thumb.setAttribute("aria-pressed", "false");

      const thumbnail = document.createElement("img");
      thumbnail.src = slideImage.getAttribute("src");
      thumbnail.alt = "";
      thumbnail.loading = "eager";
      thumbnail.decoding = "sync";
      thumbnail.fetchPriority = "high";
      thumb.append(thumbnail);
      thumb.addEventListener("click", () => goTo(index));
      thumbs.append(thumb);
    });
    thumbnailButtons = qsa(".lightbox-thumb", thumbs);
  }

  function render() {
    const maxIndex = slides.length - 1;
    activeIndex = Math.max(0, Math.min(maxIndex, activeIndex));
    track.style.transform = `translate3d(${-activeIndex * 100}%, 0, 0)`;
    if (counter) counter.textContent = `${activeIndex + 1} / ${slides.length}`;
    if (prevButton) prevButton.disabled = activeIndex === 0;
    if (nextButton) nextButton.disabled = activeIndex === maxIndex;
    thumbnailButtons.forEach((thumb, index) => {
      const isActive = index === activeIndex;
      thumb.classList.toggle("is-active", isActive);
      thumb.setAttribute("aria-pressed", String(isActive));
    });
  }

  function goTo(index) {
    activeIndex = Math.max(0, Math.min(slides.length - 1, index));
    track.style.transition = "";
    render();
    thumbnailButtons[activeIndex]?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  function openDialog() {
    if (dialog.open) return;
    activeIndex = 0;
    track.style.transition = "";
    render();
    dialog.showModal();
    syncModalBodyState();
  }

  function closeDialog() {
    if (dialog.open) dialog.close();
    syncModalBodyState();
  }

  function openAdjacentWork(direction) {
    const work =
      direction > 0 ? getNextWork("sber") : getPreviousWork("sber");
    if (!work?.opener || work.key === "sber") return;
    work.opener.click();
    closeDialog();
  }

  openers.forEach((opener) => {
    opener.addEventListener("click", (event) => {
      event.preventDefault();
      openDialog();
    });
  });

  prevButton?.addEventListener("click", () => goTo(activeIndex - 1));
  nextButton?.addEventListener("click", () => goTo(activeIndex + 1));
  closeButton?.addEventListener("click", closeDialog);
  nextWorkButton?.addEventListener("click", () => openAdjacentWork(1));
  prevWorkButton?.addEventListener("click", () => openAdjacentWork(-1));

  dialog.addEventListener("close", () => {
    syncModalBodyState();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(activeIndex + 1);
    }
  });

  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragDistance = 0;
  let dragPointer = null;

  stage?.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest("button")) return;
    dragging = true;
    dragPointer = event.pointerId;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragDistance = 0;
    track.style.transition = "none";
    stage.setPointerCapture?.(event.pointerId);
  });

  stage?.addEventListener("pointermove", (event) => {
    if (!dragging || event.pointerId !== dragPointer) return;
    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 18) return;
    dragDistance = dx;
    track.style.transform = `translate3d(calc(${-activeIndex * 100}% + ${dx}px), 0, 0)`;
  });

  function finishDrag(event) {
    if (!dragging || (event && event.pointerId !== dragPointer)) return;
    dragging = false;
    dragPointer = null;
    track.style.transition = "";
    if (dragDistance < -60 && activeIndex < slides.length - 1) {
      activeIndex += 1;
    } else if (dragDistance > 60 && activeIndex > 0) {
      activeIndex -= 1;
    }
    dragDistance = 0;
    render();
    stage?.releasePointerCapture?.(event?.pointerId);
  }

  stage?.addEventListener("pointerup", finishDrag);
  stage?.addEventListener("pointercancel", finishDrag);
  render();
}

initSberDialog();

/* ---------------------------------------------------------
   Compact career path
   --------------------------------------------------------- */

function initPath() {
  const path = qs("[data-path]");
  if (!path) return;

  const buttons = qsa("[data-path-index]", path);
  const detail = qs("[data-path-detail]", path);
  const entries = [
    {
      title: "Колледж малого бизнеса №4, Москва",
      text: "факультет «графический дизайн»",
    },
    {
      title: "ООО «Моссклад»",
      text: "графический дизайнер",
    },
    {
      title: "ООО «Аудиосистемы»",
      text: "дизайнер ✦ руководитель отдела дизайна",
    },
    {
      title: "ООО «МАТУРО»",
      text: "руководитель отдела дизайна",
    },
  ];

  function selectPath(index) {
    const entry = entries[index];
    if (!entry || !detail) return;

    buttons.forEach((button, buttonIndex) => {
      button.setAttribute("aria-pressed", String(buttonIndex === index));
    });

    detail.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = entry.title;
    const text = document.createElement("span");
    text.textContent = entry.text;
    detail.append(title, text);
  }

  buttons.forEach((button, index) => {
    button.addEventListener("click", () => selectPath(index));
    button.addEventListener("pointerenter", () => selectPath(index));
    button.addEventListener("focus", () => selectPath(index));
  });

  selectPath(0);
}

initPath();

/* ---------------------------------------------------------
   Clients marquee: never pauses on hover, drags with mouse
   or finger, and loops seamlessly
   --------------------------------------------------------- */

function initClientsMarquee() {
  const marquee = qs(".clients-marquee");
  const track = qs(".clients-track", marquee);
  if (!marquee || !track) return;

  const sets = qsa(".clients-set", track);
  if (sets.length < 2) return;

  let dragging = false;
  let dragPointer = null;
  let dragStartX = 0;
  let dragStartScroll = 0;
  let position = null;
  let lastTime = 0;

  function oneSetWidth() {
    return track.scrollWidth / sets.length;
  }

  function step(time) {
    const width = oneSetWidth();
    if (width > 0 && !dragging && marquee.getClientRects().length) {
      if (position === null || Math.abs(marquee.scrollLeft - position) > 1) {
        position = marquee.scrollLeft;
      }
      if (position > width) position -= width;
      const delta = lastTime ? Math.min(time - lastTime, 50) : 16;
      position -= (width / 54) * (delta / 1000);
      if (position < 0) position += width;
      marquee.scrollLeft = position;
    }
    lastTime = time;
    requestAnimationFrame(step);
  }

  requestAnimationFrame(() => {
    marquee.scrollLeft = oneSetWidth();
    position = marquee.scrollLeft;
    requestAnimationFrame(step);
  });

  marquee.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragging = true;
    dragPointer = event.pointerId;
    dragStartX = event.clientX;
    dragStartScroll = marquee.scrollLeft;
    position = dragStartScroll;
    marquee.classList.add("is-dragging");
    if (event.pointerType === "mouse") {
      event.preventDefault();
      marquee.setPointerCapture?.(event.pointerId);
    }
  });

  marquee.addEventListener("pointermove", (event) => {
    if (!dragging || event.pointerId !== dragPointer) return;
    if (event.pointerType === "mouse") {
      position = dragStartScroll - (event.clientX - dragStartX);
      marquee.scrollLeft = position;
    }
  });

  function finishDrag(event) {
    if (!dragging || (event && event.pointerId !== dragPointer)) return;
    dragging = false;
    position = marquee.scrollLeft;
    marquee.classList.remove("is-dragging");
    if (
      event?.pointerId != null &&
      marquee.hasPointerCapture?.(event.pointerId)
    ) {
      marquee.releasePointerCapture(event.pointerId);
    }
    dragPointer = null;
  }

  marquee.addEventListener("pointerup", finishDrag);
  marquee.addEventListener("pointercancel", finishDrag);
}

initClientsMarquee();

/* ---------------------------------------------------------
   Footer year
   --------------------------------------------------------- */

qsa("[data-year]").forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});
