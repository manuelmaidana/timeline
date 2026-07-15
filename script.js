(() => {
  const STORAGE_KEY = "timeline.moments.v2";
  const track = document.getElementById("track");
  const overlay = document.getElementById("overlay");
  const CURRENT_YEAR = new Date().getFullYear();
  const YEAR_MIN = 1950;
  const YEAR_MAX = CURRENT_YEAR + 10;
  const YEAR_ITEM_HEIGHT = 34;

  const seed = [
    { id: "1", date: "2019", title: "Where it started", subtitle: "The first spark", content: "Tap any moment to open it up and edit the story. Tap the + tile at the end to add a new one." },
    { id: "2", date: "2021", title: "A turning point", subtitle: "", content: "" },
    { id: "3", date: "2023", title: "Something changed", subtitle: "", content: "" },
    { id: "4", date: "2025", title: "Today", subtitle: "", content: "" },
  ];

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return seed;
  }

  let moments = load();
  sortMoments();

  function sortMoments() {
    moments.sort((a, b) => (parseInt(a.date, 10) || 0) - (parseInt(b.date, 10) || 0));
  }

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
        ${m.subtitle ? `<p class="moment-subtitle">${escapeHtml(m.subtitle)}</p>` : ""}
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
      const m = { id: String(Date.now()), date: CURRENT_YEAR.toString(), title: "", subtitle: "", content: "" };
      moments.push(m);
      sortMoments();
      save();
      render();
      requestAnimationFrame(() => {
        const newEl = track.querySelector(`.moment[data-id="${m.id}"]`);
        if (newEl) newEl.scrollIntoView({ inline: "center", behavior: "instant" });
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
        <button class="year-btn" type="button">${escapeHtml(m.date)}</button>
        <span class="save-indicator">Saved</span>
      </div>
      <div class="zoomed-body">
        <textarea class="zoomed-title" rows="1" placeholder="Title">${m.title}</textarea>
        <textarea class="zoomed-subtitle" rows="1" placeholder="Subtitle">${m.subtitle}</textarea>
        <textarea class="zoomed-content" placeholder="Write the story of this moment…">${m.content}</textarea>
      </div>
    `;

    overlay.appendChild(zEl);

    const closeBtn = zEl.querySelector(".close-btn");
    const yearBtn = zEl.querySelector(".year-btn");
    const titleInput = zEl.querySelector(".zoomed-title");
    const subtitleInput = zEl.querySelector(".zoomed-subtitle");
    const contentInput = zEl.querySelector(".zoomed-content");
    const savedTag = zEl.querySelector(".save-indicator");

    autoGrow(titleInput);
    autoGrow(subtitleInput);
    autoGrow(contentInput);

    let saveTimer = null;
    function scheduleSave() {
      m.title = titleInput.value;
      m.subtitle = subtitleInput.value;
      m.content = contentInput.value;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        save();
        flashSaved();
      }, 400);
    }
    function flashSaved() {
      savedTag.classList.add("show");
      setTimeout(() => savedTag.classList.remove("show"), 900);
    }
    [titleInput, subtitleInput, contentInput].forEach((input) => {
      input.addEventListener("input", () => {
        autoGrow(input);
        scheduleSave();
      });
    });

    yearBtn.addEventListener("click", () => {
      openYearPicker(m.date, (newYear) => {
        if (newYear === m.date) return;
        m.date = newYear;
        yearBtn.textContent = newYear;
        sortMoments();
        save();
        flashSaved();
        render();
        const refreshedEl = track.querySelector(`.moment[data-id="${m.id}"]`);
        if (refreshedEl) {
          refreshedEl.classList.add("is-active");
          activeState.sourceEl = refreshedEl;
        }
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
    const existingSub = sourceEl.querySelector(".moment-subtitle");
    if (m.subtitle) {
      if (existingSub) {
        existingSub.textContent = m.subtitle;
      } else {
        const sub = document.createElement("p");
        sub.className = "moment-subtitle";
        sub.textContent = m.subtitle;
        sourceEl.querySelector(".moment-title").insertAdjacentElement("afterend", sub);
      }
    } else if (existingSub) {
      existingSub.remove();
    }
    sourceEl.querySelector(".moment-preview").textContent = m.content || "Tap to write…";
  }

  function autoGrow(el) {
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }

  // --- Year picker (scroll wheel) ---
  function openYearPicker(currentYear, onCommit) {
    const years = [];
    for (let y = YEAR_MIN; y <= YEAR_MAX; y++) years.push(y);
    const startIndex = Math.max(0, years.indexOf(parseInt(currentYear, 10)));

    const picker = document.createElement("div");
    picker.className = "year-picker";
    picker.innerHTML = `
      <div class="year-picker-backdrop"></div>
      <div class="year-picker-sheet">
        <div class="year-picker-header">
          <span>Select year</span>
          <button class="year-picker-done" type="button">Done</button>
        </div>
        <div class="year-wheel">
          <div class="year-wheel-highlight"></div>
          <div class="year-wheel-list">
            <div class="year-wheel-pad"></div>
            ${years.map((y) => `<div class="year-wheel-item" data-year="${y}">${y}</div>`).join("")}
            <div class="year-wheel-pad"></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(picker);

    const list = picker.querySelector(".year-wheel-list");
    const items = Array.from(picker.querySelectorAll(".year-wheel-item"));
    const backdrop = picker.querySelector(".year-picker-backdrop");
    const doneBtn = picker.querySelector(".year-picker-done");

    let selectedYear = years[startIndex];

    function markSelected(year) {
      items.forEach((it) => it.classList.toggle("selected", parseInt(it.dataset.year, 10) === year));
    }

    function scrollToIndex(index, smooth) {
      list.scrollTo({ top: index * YEAR_ITEM_HEIGHT, behavior: smooth ? "smooth" : "instant" });
    }

    markSelected(selectedYear);
    scrollToIndex(startIndex, false);

    let scrollTimer = null;
    function onScroll() {
      const index = Math.round(list.scrollTop / YEAR_ITEM_HEIGHT);
      const clamped = Math.min(Math.max(index, 0), years.length - 1);
      const year = years[clamped];
      if (year !== selectedYear) {
        selectedYear = year;
        markSelected(selectedYear);
        onCommit(String(selectedYear));
      }
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        scrollToIndex(clamped, true);
      }, 120);
    }
    list.addEventListener("scroll", onScroll, { passive: true });

    items.forEach((it) => {
      it.addEventListener("click", () => {
        const idx = years.indexOf(parseInt(it.dataset.year, 10));
        scrollToIndex(idx, true);
      });
    });

    function close() {
      picker.classList.remove("open");
      list.removeEventListener("scroll", onScroll);
      setTimeout(() => picker.remove(), 300);
    }

    doneBtn.addEventListener("click", close);
    backdrop.addEventListener("click", close);

    requestAnimationFrame(() => picker.classList.add("open"));
  }

  render();
})();
