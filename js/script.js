/**
 * Tanmay Dawande — Portfolio
 * Minimal, lightweight scripts.
 */

(function () {
  "use strict";

  const projects = [
    {
      title: "babel-tcp",
      description: "A CLI client-server chat with length-prefixed packet framing and hybrid encryption - RSA implemented from raw math, used to bootstrap a 256-bit AES-GCM session.",
      tags: ["Python", "Sockets", "RSA", "AES-GCM"],
      url: "https://github.com/TanmayDawande/babel-tcp",
    },
    {
      title: "vigil-ids",
      description: "Machine learning network intrusion detector on CIC-IDS-2017, evaluated by file split to avoid leakage. work in progress.",
      tags: ["Python", "Machine Learning", "Network Security"],
      url: "https://github.com/TanmayDawande/vigil-ids",
    },
    {
      title: "quizgenai",
      description: "Generate a quiz from a PPT/PPTX or a PDF or a YouTube video or even a link.",
      tags: ["Python", "AI", "Streamlit"],
      url: "https://github.com/TanmayDawande/quizgenai",
    },
    {
      title: "Vitian-auto-signin",
      description: "Headless authentication daemon for university campus captive portals with session persistence.",
      tags: ["Python", "Automation", "Network Auth"],
      url: "https://github.com/TanmayDawande/Vitian-auto-signin",
    },
    {
      title: "HandTracker",
      description: "Real-time computer vision pipeline tracking hand landmarks for low-latency gesture recognition.",
      tags: ["Python", "OpenCV", "MediaPipe"],
      url: "https://github.com/TanmayDawande/HandTracker",
    },
  ];

  const escapeHtml = (val) =>
    String(val ?? "").replace(/[&<>'"]/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;",
    }[c]));

  function renderProjects() {
    const grid = document.querySelector("#project-grid");
    if (!grid) return;

    const limit = grid.dataset.limit ? Number(grid.dataset.limit) : projects.length;
    const items = projects.slice(0, limit);

    grid.innerHTML = items
      .map(
        (p) => `
        <a class="project-card" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">
          <div class="card-header">
            <span class="card-title">${escapeHtml(p.title)}</span>
            <span class="card-arrow">↗</span>
          </div>
          <p class="card-desc">${escapeHtml(p.description)}</p>
          <div class="card-tags">
            ${(p.tags || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}
          </div>
        </a>
      `
      )
      .join("");
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
  renderProjects();
})();
