const experienceMain = document.querySelector(".experience-main");

if (experienceMain && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const experienceSections = Array.from(
    experienceMain.querySelectorAll(".experience-section")
  );
  experienceMain.classList.add("is-entering");

  if ("IntersectionObserver" in window) {
    experienceSections.forEach((section) => section.classList.add("is-pending"));

    const sectionObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove("is-pending");
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .1 });

    experienceSections.forEach((section) => sectionObserver.observe(section));
  }
}
