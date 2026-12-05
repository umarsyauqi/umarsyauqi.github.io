document.querySelectorAll("[data-scroll-spy]").forEach((nav) => {
  const indicator = nav.querySelector("[data-nav-indicator]");
  const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const items = links.map((link) => ({
    link,
    section: document.getElementById(link.getAttribute("href").slice(1))
  }));
  const validItems = items.filter((item) => item.section);

  if (!indicator || validItems.length === 0) {
    return;
  }

  items
    .filter((item) => !item.section)
    .forEach((item) => {
      console.error("Scroll-spy link has no matching section:", item.link.getAttribute("href"));
    });

  let activeLink = links.find((link) => link.hasAttribute("aria-current")) || links[0];

  const positionIndicator = () => {
    const navBounds = nav.getBoundingClientRect();
    const linkBounds = activeLink.getBoundingClientRect();
    const left = linkBounds.left - navBounds.left - nav.clientLeft + nav.scrollLeft;

    indicator.style.width = `${linkBounds.width}px`;
    indicator.style.transform = `translateX(${left}px)`;
  };

  const setActiveLink = (link) => {
    activeLink = link;
    links.forEach((item) => {
      if (item === link) {
        item.setAttribute("aria-current", "page");
      } else {
        item.removeAttribute("aria-current");
      }
    });
    positionIndicator();
  };

  nav.classList.add("is-enhanced");
  setActiveLink(activeLink);
  window.addEventListener("resize", positionIndicator, { passive: true });
  window.addEventListener("load", positionIndicator, { once: true });

  links.forEach((link) => {
    link.addEventListener("click", () => setActiveLink(link));
  });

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

    const center = window.innerHeight * 0.3;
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
