document.querySelectorAll("[data-scroll-spy]").forEach((nav) => {
  const bubble = nav.querySelector("[data-nav-indicator]");
  const links = Array.from(
    nav.querySelectorAll(".site-nav-list > li:not(.resume-nav-item) > a")
  );
  const items = links.map((link) => ({
    link,
    section: link.getAttribute("href").startsWith("#")
      ? document.getElementById(link.getAttribute("href").slice(1))
      : null
  }));
  const validItems = items.filter((item) => item.section);

  if (!bubble || links.length === 0) {
    return;
  }

  items
    .filter((item) => item.link.getAttribute("href").startsWith("#") && !item.section)
    .forEach((item) => {
      console.error("Scroll-spy link has no matching section:", item.link.getAttribute("href"));
    });

  let activeLink = links.find((link) => link.hasAttribute("aria-current")) || links[0];
  let slideAnimation = null;

  const getBubbleLeft = () => {
    const navBounds = nav.getBoundingClientRect();
    const bubbleBounds = bubble.getBoundingClientRect();
    return bubbleBounds.left - navBounds.left - nav.clientLeft + nav.scrollLeft;
  };

  const positionBubble = (link, animate = true) => {
    const navBounds = nav.getBoundingClientRect();
    const linkBounds = link.getBoundingClientRect();
    const targetLeft = linkBounds.left - navBounds.left - nav.clientLeft + nav.scrollLeft;
    const fromLeft = bubble.getBoundingClientRect().width > 0
      ? getBubbleLeft()
      : targetLeft;

    if (slideAnimation) {
      bubble.style.transform = `translateX(${fromLeft}px)`;
      slideAnimation.cancel();
      slideAnimation = null;
    }

    bubble.style.width = `${linkBounds.width}px`;
    activeLink = link;

    links.forEach((item) => {
      if (item === link) {
        item.setAttribute("aria-current", "page");
      } else {
        item.removeAttribute("aria-current");
      }
    });

    if (
      !animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof bubble.animate !== "function"
    ) {
      bubble.style.transform = `translateX(${targetLeft}px)`;
      return;
    }

    slideAnimation = bubble.animate([
      { transform: `translateX(${fromLeft}px) scaleX(1) scaleY(1)` },
      {
        transform: `translateX(${targetLeft}px) scaleX(1.15) scaleY(.92)`,
        offset: .72,
        easing: "cubic-bezier(.34, 1.56, .64, 1)"
      },
      { transform: `translateX(${targetLeft}px) scaleX(1) scaleY(1)` }
    ], {
      duration: 500,
      easing: "cubic-bezier(.34, 1.56, .64, 1)",
      fill: "forwards"
    });

    const animation = slideAnimation;
    animation.onfinish = () => {
      bubble.style.transform = `translateX(${targetLeft}px)`;
      animation.cancel();
      if (slideAnimation === animation) {
        slideAnimation = null;
      }
    };
  };

  const setActiveLink = (link, animate = true) => {
    positionBubble(link, animate);
  };

  nav.classList.add("is-enhanced");
  setActiveLink(activeLink, false);
  window.addEventListener("resize", () => setActiveLink(activeLink, false), { passive: true });
  window.addEventListener("load", () => setActiveLink(activeLink, false), { once: true });

  links.forEach((link) => {
    link.addEventListener("click", () => setActiveLink(link));
    link.addEventListener("pointerdown", () => bubble.classList.add("is-pressed"));
  });
  window.addEventListener("pointerup", () => bubble.classList.remove("is-pressed"));
  window.addEventListener("pointercancel", () => bubble.classList.remove("is-pressed"));

  if (validItems.length === 0) {
    return;
  }

  if (!("IntersectionObserver" in window)) {
    console.error("IntersectionObserver is required for navigation scroll-spy.");
    return;
  }

  const sectionLinks = new Map(
    validItems.map(({ link, section }) => [section, link])
  );
  const observer = new IntersectionObserver((entries) => {
    const visibleSections = entries.filter((entry) => entry.isIntersecting);
    if (visibleSections.length === 0) {
      return;
    }

    const center = window.innerHeight * .3;
    const currentSection = visibleSections.reduce((closest, entry) =>
      Math.abs(entry.boundingClientRect.top - center) <
      Math.abs(closest.boundingClientRect.top - center)
        ? entry
        : closest
    );
    const currentLink = sectionLinks.get(currentSection.target);

    if (currentLink) {
      setActiveLink(currentLink);
    }
  }, {
    rootMargin: "-15% 0px -55% 0px",
    threshold: 0
  });

  validItems.forEach(({ section }) => observer.observe(section));
});
