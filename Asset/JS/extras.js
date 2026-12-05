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
  const stateByMarquee = new WeakMap();
  const warnedSources = new Set();

  const getImageSource = (image) => image.getAttribute("src") || image.src;
  const getClones = (track) => Array.from(track.children)
    .filter((child) => child.hasAttribute("data-marquee-clone"));
  const getAnimation = (track) => typeof track.getAnimations === "function"
    ? track.getAnimations().find((animation) => animation.animationName === "extras-marquee-scroll")
    : null;

  const scheduleRemeasure = (state) => {
    if (state.measureFrame) {
      return;
    }

    state.measureFrame = window.requestAnimationFrame(() => {
      state.measureFrame = 0;
      updateMarqueeLayout(state);
    });
  };

  const handleImageLoad = (state, image) => {
    state.failedImages.delete(image);
    image.classList.remove("is-image-error");
    scheduleRemeasure(state);
  };

  const handleImageError = (state, image) => {
    state.failedImages.add(image);
    image.classList.add("is-image-error");

    const source = getImageSource(image);
    if (!warnedSources.has(source)) {
      warnedSources.add(source);
      console.warn("Extras image failed to load:", source);
    }

    scheduleRemeasure(state);
  };

  const watchImage = (state, image) => {
    image.addEventListener("load", () => handleImageLoad(state, image));
    image.addEventListener("error", () => handleImageError(state, image));
  };

  const waitForImage = (state, image) => {
    if (image.naturalWidth > 0 || state.failedImages.has(image)) {
      return Promise.resolve();
    }

    let imagePromise = state.imagePromises.get(image);
    if (!imagePromise) {
      imagePromise = new Promise((resolve) => {
        image.addEventListener("load", resolve, { once: true });
        image.addEventListener("error", resolve, { once: true });
      });
      state.imagePromises.set(image, imagePromise);
    }

    return imagePromise;
  };

  const getVisibleImages = (state) => {
    const strip = state.marquee.getBoundingClientRect();
    const visibleBounds = {
      left: Math.max(strip.left, 0),
      right: Math.min(strip.right, window.innerWidth),
      top: Math.max(strip.top, 0),
      bottom: Math.min(strip.bottom, window.innerHeight)
    };

    return state.images.filter((image) => {
      if (state.failedImages.has(image)) {
        return false;
      }

      const bounds = image.getBoundingClientRect();
      return bounds.width > 0 && bounds.height > 0
        && bounds.right > visibleBounds.left && bounds.left < visibleBounds.right
        && bounds.bottom > visibleBounds.top && bounds.top < visibleBounds.bottom;
    });
  };

  const promoteVisibleImages = (state, images) => {
    images.forEach((image) => {
      if (!state.failedImages.has(image)) {
        image.loading = "eager";
      }
    });
  };

  const cloneImageSet = (state) => {
    const clone = state.originalSet.cloneNode(true);
    clone.removeAttribute("data-marquee-set");
    clone.setAttribute("data-marquee-clone", "");
    clone.setAttribute("aria-hidden", "true");
    clone.querySelectorAll("img").forEach((image) => {
      image.alt = "";
      image.loading = "eager";
      image.removeAttribute("fetchpriority");
      watchImage(state, image);
    });
    return clone;
  };

  const updateMarqueeLayout = (state) => {
    const { marquee, track, originalSet } = state;
    const clones = getClones(track);

    if (motionPreference.matches) {
      clones.forEach((clone) => clone.remove());
      marquee.classList.remove("is-ready");
      return;
    }

    const setWidth = originalSet.getBoundingClientRect().width;
    const gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;
    if (!setWidth) {
      return;
    }

    const animation = getAnimation(track);
    const timing = animation && animation.effect.getTiming();
    const duration = timing && Number(timing.duration);
    const currentTime = animation && Number(animation.currentTime);
    const phase = duration > 0 && Number.isFinite(currentTime)
      ? (currentTime % duration) / duration
      : null;

    const cycleWidth = setWidth + gap;
    marquee.style.setProperty("--marquee-distance", `${-cycleWidth}px`);
    marquee.style.setProperty("--marquee-duration", `${cycleWidth / 24}s`);

    if (state.started) {
      const requiredWidth = marquee.clientWidth * 2;
      let currentClones = getClones(track);

      while (currentClones.length === 0 || track.scrollWidth < requiredWidth) {
        const previousWidth = track.scrollWidth;
        const clone = cloneImageSet(state);
        track.append(clone);
        currentClones.push(clone);

        if (track.scrollWidth <= previousWidth) {
          console.error("Could not extend photo strip to the required width:", marquee.id);
          break;
        }
      }

      while (currentClones.length > 1) {
        const lastClone = currentClones.pop();
        lastClone.remove();

        if (track.scrollWidth < requiredWidth) {
          track.append(lastClone);
          currentClones.push(lastClone);
          break;
        }
      }

      marquee.classList.add("is-ready");
    }

    if (phase !== null) {
      const updateId = ++state.animationUpdateId;
      window.requestAnimationFrame(() => {
        if (updateId !== state.animationUpdateId) {
          return;
        }

        const updatedAnimation = getAnimation(track);
        const updatedDuration = updatedAnimation
          && Number(updatedAnimation.effect.getTiming().duration);
        if (updatedAnimation && updatedDuration > 0) {
          updatedAnimation.currentTime = phase * updatedDuration;
        }
      });
    }
  };

  const cancelPendingStart = (state) => {
    if (!state.pendingStart) {
      return;
    }

    state.startToken++;
    state.pendingStart = false;
    window.clearTimeout(state.startTimer);
    state.startTimer = 0;
  };

  const startWhenReady = (state) => {
    if (state.started || state.pendingStart || motionPreference.matches
      || !state.marquee.classList.contains("is-in-view")) {
      return;
    }

    const visibleImages = getVisibleImages(state);
    promoteVisibleImages(state, visibleImages);

    const token = ++state.startToken;
    state.pendingStart = true;
    const imagesReady = Promise.all(visibleImages.map((image) => waitForImage(state, image)));
    let timerId = 0;
    const timeout = new Promise((resolve) => {
      timerId = window.setTimeout(resolve, 3000);
      state.startTimer = timerId;
    });

    Promise.race([imagesReady, timeout]).then(() => {
      if (state.startTimer === timerId) {
        window.clearTimeout(timerId);
        state.startTimer = 0;
      }
      if (token !== state.startToken) {
        return;
      }

      state.pendingStart = false;
      if (motionPreference.matches || !state.marquee.classList.contains("is-in-view")) {
        return;
      }

      visibleImages.forEach((image) => {
        if (image.complete && image.naturalWidth === 0) {
          handleImageError(state, image);
        }
      });
      state.started = true;
      updateMarqueeLayout(state);
    });
  };

  const setMarqueeVisibility = (state, isVisible) => {
    state.marquee.classList.toggle("is-in-view", isVisible);
    if (isVisible) {
      startWhenReady(state);
    } else {
      cancelPendingStart(state);
    }
  };

  const marqueeObserver = hasIntersectionObserver
    ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const state = stateByMarquee.get(entry.target);
        if (state) {
          setMarqueeVisibility(state, entry.isIntersecting);
        }
      });
    })
    : null;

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

    const state = {
      marquee,
      track,
      originalSet,
      images,
      failedImages: new WeakSet(),
      imagePromises: new WeakMap(),
      pendingStart: false,
      started: false,
      startTimer: 0,
      startToken: 0,
      measureFrame: 0,
      animationUpdateId: 0
    };
    marqueeStates.push(state);
    stateByMarquee.set(marquee, state);
    images.forEach((image) => watchImage(state, image));

    updateMarqueeLayout(state);

    if (marqueeObserver) {
      marqueeObserver.observe(marquee);
    } else {
      const bounds = marquee.getBoundingClientRect();
      setMarqueeVisibility(
        state,
        bounds.bottom > 0 && bounds.top < window.innerHeight
      );
    }

    if (hasIntersectionObserver) {
      state.imageObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !state.failedImages.has(entry.target)) {
            entry.target.loading = "eager";
          }
        });
      }, { root: marquee, rootMargin: "0px 80px" });

      images.forEach((image) => state.imageObserver.observe(image));
    } else {
      images.forEach((image) => {
        image.loading = "eager";
      });
    }
  });

  let resizeFrame = 0;
  window.addEventListener("resize", () => {
    if (resizeFrame) {
      return;
    }

    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = 0;
      marqueeStates.forEach(updateMarqueeLayout);
      if (!marqueeObserver) {
        marqueeStates.forEach((state) => {
          const bounds = state.marquee.getBoundingClientRect();
          setMarqueeVisibility(
            state,
            bounds.bottom > 0 && bounds.top < window.innerHeight
          );
        });
      }
    });
  }, { passive: true });

  const updateMotionPreference = () => {
    marqueeStates.forEach((state) => {
      if (motionPreference.matches) {
        cancelPendingStart(state);
        updateMarqueeLayout(state);
      } else if (state.started) {
        updateMarqueeLayout(state);
      } else if (state.marquee.classList.contains("is-in-view")) {
        startWhenReady(state);
      }
    });
  };
  if (motionPreference.addEventListener) {
    motionPreference.addEventListener("change", updateMotionPreference);
  } else if (motionPreference.addListener) {
    motionPreference.addListener(updateMotionPreference);
  }

  if (!marqueeObserver) {
    window.addEventListener("scroll", () => {
      marqueeStates.forEach((state) => {
        const bounds = state.marquee.getBoundingClientRect();
        setMarqueeVisibility(
          state,
          bounds.bottom > 0 && bounds.top < window.innerHeight
        );
      });
    }, { passive: true });
  }
})();
