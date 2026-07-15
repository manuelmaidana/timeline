(() => {
  const STORAGE_KEY = "timeline.moments.v3";
  const stage = document.querySelector(".stage");
  const canvas = document.getElementById("track");
  const overlay = document.getElementById("overlay");
  const CURRENT_YEAR = new Date().getFullYear();
  const YEAR_MIN = 1950;
  const YEAR_MAX = CURRENT_YEAR + 10;
  const YEAR_ITEM_HEIGHT = 34;

  // Canvas layout constants (px, in canvas-local coordinate space)
  const ROOT_GAP = 190;
  const ALT_Y = 95;
  const BRANCH_DX = 165;
  const BRANCH_DY = 145;
  const DRAG_THRESHOLD = 6;

  const seed = [
    { id: "1", date: "2019", title: "Where it started", subtitle: "The first spark", content: "Tap any moment to open it up and edit the story. Drag the map to pan around, and use the side handles to branch off a moment.", parentId: null, side: null },
    { id: "2", date: "2021", title: "A turning point", subtitle: "", content: "", parentId: null, side: null },
    { id: "3", date: "2023", title: "Something changed", subtitle: "", content: "", parentId: null, side: null },
    { id: "4", date: "2025", title: "Today", subtitle: "", content: "", parentId: null, side: null },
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

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
  }

  // --- Position computation (tree layout on a 2D canvas) ---
  function computePositions() {
    const pos = new Map();
    const byParent = new Map();
    moments.forEach((m) => {
      const key = m.parentId || "__root__";
      if (!byParent.has(key)) byParent.set(key, []);
      byParent.get(key).push(m);
    });

    const roots = (byParent.get("__root__") || [])
      .slice()
      .sort((a, b) => (parseInt(a.date, 10) || 0) - (parseInt(b.date, 10) || 0));

    roots.forEach((m, i) => {
      pos.set(m.id, { x: i * ROOT_GAP, y: i % 2 === 0 ? -ALT_Y : ALT_Y });
      placeChildren(m, pos, byParent);
    });

    const addTileX = roots.length * ROOT_GAP;
    return { pos, addTileX, roots };
  }

  function placeChildren(parent, pos, byParent) {
    const children = byParent.get(parent.id) || [];
    const parentPos = pos.get(parent.id);
    children.forEach((child) => {
      const dx = child.side === "left" ? -BRANCH_DX : BRANCH_DX;
      pos.set(child.id, { x: parentPos.x + dx, y: parentPos.y + BRANCH_DY });
      placeChildren(child, pos, byParent);
    });
  }

  function childOnSide(parentId, side) {
    return moments.find((m) => m.parentId === parentId && m.side === side);
  }

  // --- Rendering ---
  function render() {
    const { pos, addTileX } = computePositions();
    canvas.innerHTML = "";
    canvas.appendChild(buildConnectors(pos));
    moments.forEach((m) => canvas.appendChild(buildMomentEl(m, pos.get(m.id))));
    canvas.appendChild(buildAddTile(addTileX));
  }

  function buildConnectors(pos) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "connectors");
    svg.setAttribute("width", "1");
    svg.setAttribute("height", "1");

    const roots = moments.filter((m) => !m.parentId).sort((a, b) => (parseInt(a.date, 10) || 0) - (parseInt(b.date, 10) || 0));
    if (roots.length > 1) {
      const first = pos.get(roots[0].id);
      const last = pos.get(roots[roots.length - 1].id);
      svg.appendChild(svgLine(first.x, 0, last.x, 0, "spine-line"));
    }
    roots.forEach((m) => {
      const p = pos.get(m.id);
      svg.appendChild(svgLine(p.x, 0, p.x, p.y, "spine-tick"));
    });

    moments.forEach((m) => {
      if (!m.parentId) return;
      const p = pos.get(m.id);
      const parentP = pos.get(m.parentId);
      if (!p || !parentP) return;
      svg.appendChild(svgLine(parentP.x, parentP.y, p.x, p.y, "branch-line"));
    });

    return svg;
  }

  function svgLine(x1, y1, x2, y2, cls) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
    line.setAttribute("class", cls);
    return line;
  }

  function buildMomentEl(m, p) {
    const el = document.createElement("div");
    el.className = "moment";
    el.dataset.id = m.id;
    el.style.left = p.x + "px";
    el.style.top = p.y + "px";

    const hasLeft = !!childOnSide(m.id, "left");
    const hasRight = !!childOnSide(m.id, "right");

    el.innerHTML = `
      <div class="moment-dot"></div>
      <div class="moment-inner">
        ${!hasLeft ? `<button class="branch-handle left" data-moment-id="${m.id}" data-side="left" aria-label="Add left branch">+</button>` : ""}
        ${!hasRight ? `<button class="branch-handle right" data-moment-id="${m.id}" data-side="right" aria-label="Add right branch">+</button>` : ""}
        <span class="moment-date">${escapeHtml(m.date)}</span>
        <h3 class="moment-title">${escapeHtml(m.title) || "Untitled"}</h3>
        ${m.subtitle ? `<p class="moment-subtitle">${escapeHtml(m.subtitle)}</p>` : ""}
        <p class="moment-preview">${escapeHtml(m.content) || "Tap to write…"}</p>
      </div>
    `;
    return el;
  }

  function buildAddTile(x) {
    const el = document.createElement("div");
    el.className = "moment add-tile";
    el.style.left = x + "px";
    el.style.top = "0px";
    el.innerHTML = `
      <div class="moment-dot"></div>
      <div class="moment-inner">+</div>
    `;
    return el;
  }

  function addRootMoment() {
    const m = { id: String(Date.now()), date: CURRENT_YEAR.toString(), title: "", subtitle: "", content: "", parentId: null, side: null };
    moments.push(m);
    save();
    render();
  }

  function createBranch(parentId, side) {
    if (childOnSide(parentId, side)) return;
    const parent = moments.find((m) => m.id === parentId);
    if (!parent) return;
    const m = { id: String(Date.now() + Math.random()), date: parent.date, title: "", subtitle: "", content: "", parentId, side };
    moments.push(m);
    save();
    render();
  }

  // --- Zoom editor ---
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
        save();
        flashSaved();
        render();
        const refreshedEl = canvas.querySelector(`.moment[data-id="${m.id}"]`);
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

  // --- Pannable 2D canvas (drag to pan, tap to act) ---
  let panX = 0;
  let panY = 0;
  let pointer = null;

  function applyPan() {
    canvas.style.transform = `translate3d(${panX}px, ${panY}px, 0)`;
  }

  function initPan() {
    const stageRect = stage.getBoundingClientRect();
    panX = 70;
    panY = stageRect.height / 2;
    applyPan();
  }

  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    pointer = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: panX,
      startPanY: panY,
      dragged: false,
      target: e.target,
    };
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener("pointermove", (e) => {
    if (!pointer || pointer.id !== e.pointerId) return;
    const dx = e.clientX - pointer.startX;
    const dy = e.clientY - pointer.startY;
    if (!pointer.dragged && (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD)) {
      pointer.dragged = true;
      stage.classList.add("panning");
    }
    if (pointer.dragged) {
      panX = pointer.startPanX + dx;
      panY = pointer.startPanY + dy;
      applyPan();
    }
  });

  function endPointer(e) {
    if (!pointer || pointer.id !== e.pointerId) return;
    if (!pointer.dragged) handleTap(pointer.target);
    stage.classList.remove("panning");
    pointer = null;
  }
  stage.addEventListener("pointerup", endPointer);
  stage.addEventListener("pointercancel", endPointer);

  function handleTap(target) {
    const handle = target.closest(".branch-handle");
    if (handle) {
      createBranch(handle.dataset.momentId, handle.dataset.side);
      return;
    }
    const addTile = target.closest(".add-tile");
    if (addTile) {
      addRootMoment();
      return;
    }
    const momentEl = target.closest(".moment");
    if (momentEl) {
      const m = moments.find((x) => x.id === momentEl.dataset.id);
      if (m) openMoment(momentEl, m);
    }
  }

  initPan();
  render();
})();
