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

const projectDialog = document.getElementById("campus-electricity-dialog");
const projectTrigger = document.querySelector(".project-showcase-trigger");
const projectClose = projectDialog
  ? projectDialog.querySelector(".project-showcase-close")
  : null;

if (!projectDialog || !projectTrigger || !projectClose || typeof projectDialog.showModal !== "function") {
  console.error("Project details dialog is missing required markup or browser support.");
} else {
  projectTrigger.addEventListener("click", () => {
    projectDialog.showModal();
    document.body.classList.add("project-dialog-open");
  });

  projectClose.addEventListener("click", () => projectDialog.close());

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && projectDialog.open) {
      event.preventDefault();
      projectDialog.close();
    }
  }, true);

  projectDialog.addEventListener("click", (event) => {
    if (event.target !== projectDialog) {
      return;
    }

    const bounds = projectDialog.getBoundingClientRect();
    const clickedOutside = event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom;
    if (clickedOutside) {
      projectDialog.close();
    }
  });

  projectDialog.addEventListener("close", () => {
    document.body.classList.remove("project-dialog-open");
    projectTrigger.focus();
  });
}
