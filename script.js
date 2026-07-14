(() => {
  const STORAGE_KEY = "timeline.moments.v1";
  const track = document.getElementById("track");
  const overlay = document.getElementById("overlay");

  const seed = [
    { id: "1", date: "2019", title: "Where it started", content: "Tap any moment to open it up and edit the story. Tap the + tile at the end to add a new one." },
    { id: "2", date: "2021", title: "A turning point", content: "" },
    { id: "3", date: "2023", title: "Something changed", content: "" },
    { id: "4", date: "2025", title: "Today", content: "" },
  ];

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return seed;
  }

  let moments = load();

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(moments));
  }

  function render() {
    track.innerHTML = "";
    moments.forEach((m) => track.appendChild(buildMomentEl(m)));
    track.appendChild(buildAddTile());
  }

  function buildMomentEl(m) {
    const el = document.createElement("div");
    el.className = "moment";
    el.dataset.id = m.id;
    el.innerHTML = `
      <div class="moment-connector"></div>
      <div class="moment-dot"></div>
      <div class="moment-inner">
        <span class="moment-date">${escapeHtml(m.date)}</span>
        <h3 class="moment-title">${escapeHtml(m.title) || "Untitled"}</h3>
        <p class="moment-preview">${escapeHtml(m.content) || "Tap to write…"}</p>
      </div>
    `;
    el.addEventListener("click", () => openMoment(el, m));
    return el;
  }

  function buildAddTile() {
    const el = document.createElement("div");
    el.className = "moment add-tile";
    el.innerHTML = `
      <div class="moment-connector"></div>
      <div class="moment-dot"></div>
      <div class="moment-inner">+</div>
    `;
    el.addEventListener("click", () => {
      const m = { id: String(Date.now()), date: new Date().getFullYear().toString(), title: "", content: "" };
      moments.push(m);
      save();
      render();
      requestAnimationFrame(() => {
        const newEl = track.querySelector(`.moment[data-id="${m.id}"]`);
        if (newEl) {
          newEl.scrollIntoView({ inline: "center", behavior: "instant" });
          openMoment(newEl, m);
        }
      });
    });
    return el;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
  }

  let activeState = null;

  function openMoment(sourceEl, m) {
    if (activeState) return;
    const rect = sourceEl.querySelector(".moment-inner").getBoundingClientRect();
    sourceEl.classList.add("is-active");

    overlay.classList.add("dimmed");
    requestAnimationFrame(() => overlay.classList.add("show"));

    const zEl = document.createElement("div");
    zEl.className = "zoomed";
    zEl.style.top = rect.top + "px";
    zEl.style.left = rect.left + "px";
    zEl.style.width = rect.width + "px";
    zEl.style.height = rect.height + "px";
    zEl.style.borderRadius = "18px";

    zEl.innerHTML = `
      <div class="zoomed-header">
        <button class="close-btn" aria-label="Close">✕</button>
        <input class="zoomed-date" value="${escapeHtml(m.date)}" placeholder="Date" />
        <span class="save-indicator">Saved</span>
      </div>
      <div class="zoomed-body">
        <textarea class="zoomed-title" rows="1" placeholder="Title">${m.title}</textarea>
        <textarea class="zoomed-content" placeholder="Write the story of this moment…">${m.content}</textarea>
      </div>
    `;

    overlay.appendChild(zEl);

    const closeBtn = zEl.querySelector(".close-btn");
    const dateInput = zEl.querySelector(".zoomed-date");
    const titleInput = zEl.querySelector(".zoomed-title");
    const contentInput = zEl.querySelector(".zoomed-content");
    const savedTag = zEl.querySelector(".save-indicator");

    autoGrow(titleInput);
    autoGrow(contentInput);

    let saveTimer = null;
    function scheduleSave() {
      m.date = dateInput.value;
      m.title = titleInput.value;
      m.content = contentInput.value;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        save();
        savedTag.classList.add("show");
        setTimeout(() => savedTag.classList.remove("show"), 900);
      }, 400);
    }
    [dateInput, titleInput, contentInput].forEach((input) => {
      input.addEventListener("input", () => {
        if (input !== dateInput) autoGrow(input);
        scheduleSave();
      });
    });

    activeState = { sourceEl, zEl, m };

    requestAnimationFrame(() => {
      const margin = 10;
      zEl.style.top = margin + "px";
      zEl.style.left = margin + "px";
      zEl.style.width = window.innerWidth - margin * 2 + "px";
      zEl.style.height = window.innerHeight - margin * 2 + "px";
      zEl.style.borderRadius = "22px";
      zEl.classList.add("open");
    });

    const focusTimer = setTimeout(() => {
      if (!m.title) titleInput.focus();
    }, 550);

    closeBtn.addEventListener("click", () => {
      clearTimeout(focusTimer);
      closeMoment();
    });
  }

  function closeMoment() {
    if (!activeState) return;
    const { sourceEl, zEl, m } = activeState;

    save();
    updatePreview(sourceEl, m);

    const innerRect = sourceEl.querySelector(".moment-inner").getBoundingClientRect();
    zEl.classList.remove("open");
    overlay.classList.remove("show");

    requestAnimationFrame(() => {
      zEl.style.top = innerRect.top + "px";
      zEl.style.left = innerRect.left + "px";
      zEl.style.width = innerRect.width + "px";
      zEl.style.height = innerRect.height + "px";
      zEl.style.borderRadius = "18px";
    });

    const cleanup = () => {
      zEl.remove();
      overlay.classList.remove("dimmed");
      sourceEl.classList.remove("is-active");
      zEl.removeEventListener("transitionend", cleanup);
    };
    zEl.addEventListener("transitionend", cleanup);
    setTimeout(cleanup, 650);

    activeState = null;
  }

  function updatePreview(sourceEl, m) {
    sourceEl.querySelector(".moment-title").textContent = m.title || "Untitled";
    sourceEl.querySelector(".moment-preview").textContent = m.content || "Tap to write…";
  }

  function autoGrow(el) {
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }

  render();
})();
