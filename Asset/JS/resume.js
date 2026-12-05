const resumeViewer = document.querySelector(".resume-pdf");
const resumeFallback = resumeViewer?.querySelector(".resume-fallback");
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

if (resumeViewer && resumeFallback && (isIOS || navigator.pdfViewerEnabled === false)) {
  resumeViewer.replaceWith(resumeFallback);
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    window.location.href = "index.html";
  }
});
