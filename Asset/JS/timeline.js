const historyCanvas = document.querySelector(".history-canvas");
const historyStops = Array.from(document.querySelectorAll(".history-stop"));
const historyMarkers = historyStops.map((stop) => stop.querySelector(".history-marker"));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

historyStops.forEach((stop) => {
  const image = stop.querySelector(".history-marker img");
  const showMonogram = () => {
    if (stop.classList.contains("has-image-fallback")) {
      return;
    }

    stop.classList.add("has-image-fallback");
    console.error("Timeline crest failed to load:", image.src);
  };

  image.addEventListener("error", showMonogram, { once: true });
  if (image.complete && image.naturalWidth === 0) {
    showMonogram();
  }
});

const revealTimeline = () => {
  historyCanvas.classList.remove("is-pending");
  historyCanvas.classList.add("is-visible");
};

if (reducedMotion.matches || !("IntersectionObserver" in window)) {
  revealTimeline();
} else {
  historyCanvas.classList.add("is-pending");
  const timelineObserver = new IntersectionObserver((entries, observer) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      revealTimeline();
      observer.disconnect();
    }
  }, { threshold: .2 });

  timelineObserver.observe(historyCanvas);
}

const mobileTimeline = window.matchMedia("(max-width: 700px)");
const closeStop = (stop) => {
  stop.classList.remove("is-open");
  stop.querySelector(".history-marker").setAttribute("aria-expanded", "false");
};

historyMarkers.forEach((marker) => {
  marker.addEventListener("click", () => {
    if (!mobileTimeline.matches) {
      return;
    }

    const stop = marker.closest(".history-stop");
    const shouldOpen = !stop.classList.contains("is-open");
    historyStops.forEach(closeStop);
    if (shouldOpen) {
      stop.classList.add("is-open");
      marker.setAttribute("aria-expanded", "true");
    }
  });

  marker.addEventListener("focus", () => marker.setAttribute("aria-expanded", "true"));
  marker.addEventListener("blur", () => {
    if (!marker.closest(".history-stop").classList.contains("is-open")) {
      marker.setAttribute("aria-expanded", "false");
    }
  });
});

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element) || !event.target.closest(".history-stop")) {
    historyStops.forEach(closeStop);
  }
});

window.addEventListener("resize", () => {
  if (!mobileTimeline.matches) {
    historyStops.forEach(closeStop);
  }
});
