document.querySelectorAll("[data-page-navigation]").forEach((header) => {
  const linksContainer = header.querySelector("[data-page-nav-links]");
  const indicator = header.querySelector("[data-page-nav-indicator]");
  const menuButton = header.querySelector(".mobile-menu-toggle");
  const overlay = header.querySelector(".mobile-nav-overlay");

  if (!linksContainer || !indicator || !menuButton || !overlay) {
    console.error("Page navigation markup is incomplete.", header);
    return;
  }

  const desktopLinks = Array.from(
    linksContainer.querySelectorAll(".page-nav-link:not(.page-nav-resume)")
  );
  const mobileLinks = Array.from(overlay.querySelectorAll(".mobile-nav-link"));
  const activeLink = desktopLinks.find((link) => link.getAttribute("aria-current") === "page");
  const resumeLink = linksContainer.querySelector(".page-nav-resume");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!activeLink || mobileLinks.length === 0) {
    console.error("Page navigation requires active desktop and mobile links.", header);
    return;
  }

  let menuOpen = false;
  let lastScrollY = window.scrollY;
  let indicatorTarget = activeLink;

  const positionIndicator = (link, animate) => {
    indicatorTarget = link;
    const linkBounds = link.getBoundingClientRect();
    const containerBounds = linksContainer.getBoundingClientRect();

    if (linkBounds.width === 0) {
      return;
    }

    const left = linkBounds.left - containerBounds.left;
    const instant = !animate || reducedMotion.matches;

    if (instant) {
      indicator.style.transition = "none";
    } else {
      indicator.style.removeProperty("transition");
    }

    indicator.style.width = `${linkBounds.width}px`;
    indicator.style.transform = `translateX(${left}px)`;

    if (instant) {
      window.requestAnimationFrame(() => indicator.style.removeProperty("transition"));
    }
  };

  const restoreActiveIndicator = () => {
    const focusedLink = desktopLinks.find((link) => link === document.activeElement);
    positionIndicator(focusedLink || activeLink, true);
  };
  const repositionIndicator = () => {
    window.requestAnimationFrame(() => positionIndicator(indicatorTarget, false));
  };

  desktopLinks.forEach((link) => {
    link.addEventListener("mouseenter", () => positionIndicator(link, true));
    link.addEventListener("focus", () => positionIndicator(link, true));
  });
  linksContainer.addEventListener("mouseleave", restoreActiveIndicator);
  linksContainer.addEventListener("focusout", (event) => {
    if (!linksContainer.contains(event.relatedTarget)) {
      positionIndicator(activeLink, true);
    }
  });
  if (resumeLink) {
    resumeLink.addEventListener("mouseenter", () => positionIndicator(activeLink, true));
    resumeLink.addEventListener("focus", () => positionIndicator(activeLink, true));
  }

  positionIndicator(activeLink, false);
  window.addEventListener("resize", repositionIndicator, { passive: true });
  window.addEventListener("load", repositionIndicator, { once: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(repositionIndicator);
  }

  const updateHeader = () => {
    const currentScrollY = window.scrollY;
    const scrollingDown = currentScrollY > lastScrollY;
    const keepVisible =
      reducedMotion.matches ||
      currentScrollY <= 120 ||
      !scrollingDown ||
      menuOpen ||
      header.contains(document.activeElement);

    header.classList.toggle("is-scrolled", currentScrollY > 24);
    header.classList.toggle("is-hidden", !keepVisible);
    lastScrollY = currentScrollY;
  };

  header.addEventListener("focusin", () => header.classList.remove("is-hidden"));
  header.addEventListener("focusout", () => window.setTimeout(updateHeader, 0));
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  const setMenuOpen = (open, restoreFocus) => {
    menuOpen = open;
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.textContent = open ? "Close" : "Menu";
    header.classList.toggle("is-menu-open", open);
    document.body.classList.toggle("nav-menu-open", open);

    if (open) {
      header.classList.remove("is-hidden");
      overlay.hidden = false;
      window.requestAnimationFrame(() => {
        if (!menuOpen) {
          return;
        }
        overlay.classList.add("is-open");
        mobileLinks[0].focus();
      });
      return;
    }

    overlay.classList.remove("is-open");
    overlay.hidden = true;
    if (restoreFocus) {
      menuButton.focus();
    }
  };

  menuButton.addEventListener("click", () => setMenuOpen(!menuOpen, true));
  mobileLinks.forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false, false));
  });
  document.addEventListener("keydown", (event) => {
    if (!menuOpen) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setMenuOpen(false, true);
      return;
    }

    if (event.key === "Tab") {
      const focusableLinks = [menuButton, ...mobileLinks];
      const firstLink = focusableLinks[0];
      const lastLink = focusableLinks[focusableLinks.length - 1];

      if (event.shiftKey && document.activeElement === firstLink) {
        event.preventDefault();
        lastLink.focus();
      } else if (!event.shiftKey && document.activeElement === lastLink) {
        event.preventDefault();
        firstLink.focus();
      } else if (!focusableLinks.includes(document.activeElement)) {
        event.preventDefault();
        firstLink.focus();
      }
    }
  });

  const updateMotionPreference = () => {
    if (reducedMotion.matches) {
      header.classList.remove("is-hidden");
    }
    updateHeader();
  };
  if (reducedMotion.addEventListener) {
    reducedMotion.addEventListener("change", updateMotionPreference);
  } else if (reducedMotion.addListener) {
    reducedMotion.addListener(updateMotionPreference);
  }
});
