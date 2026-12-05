(() => {
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const revealTargets = Array.from(document.querySelectorAll("[data-extras-reveal]"));
  const hasIntersectionObserver = "IntersectionObserver" in window;

  if (motionPreference.matches || !hasIntersectionObserver) {
    revealTargets.forEach((target) => target.classList.add("is-visible"));
  } else {
    document.documentElement.classList.add("extras-motion-enabled");
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    revealTargets.forEach((target) => revealObserver.observe(target));
  }

  const marqueeStates = [];
  const marqueeObserver = hasIntersectionObserver
    ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("is-in-view", entry.isIntersecting);
        if (entry.isIntersecting) {
          entry.target.querySelectorAll("[data-marquee-set] img").forEach((image) => {
            image.loading = "eager";
          });
        }
      });
    })
    : null;

  const waitForImage = (image) => new Promise((resolve) => {
    if (image.complete) {
      resolve();
      return;
    }

    image.addEventListener("load", resolve, { once: true });
    image.addEventListener("error", resolve, { once: true });
  }).then(async () => {
    if (!image.naturalWidth) {
      console.error("Photo strip image failed to load:", image.currentSrc || image.src);
      return;
    }

    if (typeof image.decode === "function") {
      try {
        await image.decode();
      } catch (error) {
        console.error("Photo strip image failed to decode:", image.currentSrc || image.src, error);
      }
    }
  });

  const cloneImageSet = (originalSet) => {
    const clone = originalSet.cloneNode(true);
    clone.removeAttribute("data-marquee-set");
    clone.setAttribute("data-marquee-clone", "");
    clone.setAttribute("aria-hidden", "true");
    clone.querySelectorAll("img").forEach((image) => {
      image.alt = "";
      image.loading = "eager";
    });
    return clone;
  };

  const updateMarqueeLayout = (state) => {
    const { marquee, track, originalSet } = state;
    const clones = Array.from(track.children).filter((child) => child.hasAttribute("data-marquee-clone"));

    if (motionPreference.matches) {
      clones.forEach((clone) => clone.remove());
      marquee.classList.add("is-ready");
      return;
    }

    const setWidth = originalSet.getBoundingClientRect().width;
    const gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;

    if (!setWidth) {
      return;
    }

    const cycleWidth = setWidth + gap;
    const requiredWidth = marquee.clientWidth * 2;

    marquee.style.setProperty("--marquee-distance", `${-cycleWidth}px`);
    marquee.style.setProperty("--marquee-duration", `${cycleWidth / 24}s`);

    while (clones.length === 0 || track.scrollWidth < requiredWidth) {
      const previousWidth = track.scrollWidth;
      const clone = cloneImageSet(originalSet);
      track.append(clone);
      clones.push(clone);

      if (track.scrollWidth <= previousWidth) {
        console.error("Could not extend photo strip to the required width:", marquee.id);
        break;
      }
    }

    while (clones.length > 1) {
      const lastClone = clones.pop();
      lastClone.remove();

      if (track.scrollWidth < requiredWidth) {
        track.append(lastClone);
        clones.push(lastClone);
        break;
      }
    }

    marquee.classList.add("is-ready");
  };

  document.querySelectorAll(".marquee[data-marquee]").forEach((marquee) => {
    const track = marquee.querySelector(".marquee-track");
    const originalSet = track && track.querySelector("[data-marquee-set]");
    const images = originalSet ? Array.from(originalSet.querySelectorAll("img")) : [];
    const figure = marquee.closest(".marquee-figure");
    const toggle = figure && figure.querySelector(".marquee-toggle");

    if (!track || !originalSet || images.length === 0) {
      console.error("Photo strip markup is incomplete:", marquee);
      return;
    }

    if (!toggle) {
      console.error("Photo strip is missing its Pause/Play control:", marquee);
    } else {
      toggle.addEventListener("click", () => {
        const paused = marquee.classList.toggle("is-user-paused");
        toggle.setAttribute("aria-pressed", String(paused));
        toggle.textContent = paused ? "Play" : "Pause";
      });
    }

    const state = { marquee, track, originalSet, images };
    marqueeStates.push(state);

    if (marqueeObserver) {
      marqueeObserver.observe(marquee);
    } else {
      marquee.classList.add("is-in-view");
      images.forEach((image) => {
        image.loading = "eager";
      });
    }

    Promise.all(images.map(waitForImage)).then(() => {
      updateMarqueeLayout(state);
    });
  });

  let resizeFrame = 0;
  window.addEventListener("resize", () => {
    if (resizeFrame) {
      return;
    }

    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = 0;
      marqueeStates.forEach(updateMarqueeLayout);
    });
  }, { passive: true });

  const updateMotionPreference = () => marqueeStates.forEach(updateMarqueeLayout);
  if (motionPreference.addEventListener) {
    motionPreference.addEventListener("change", updateMotionPreference);
  } else if (motionPreference.addListener) {
    motionPreference.addListener(updateMotionPreference);
  }
})();
