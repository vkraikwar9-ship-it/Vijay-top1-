(() => {
  const STORAGE_KEY = "vijay_top1_custom_urls_v1";
  const DL_KEY = "vijay_top1_downloads_v1";
  const VIEW_KEY = "vijay_top1_views_v1";

  let apps = [];
  let activeCategory = "All";
  let searchQuery = "";
  let editingAppId = null;

  const els = {
    splash: document.getElementById("welcome-screen"),
    skipSplash: document.getElementById("skip-splash"),
    search: document.getElementById("search-input"),
    tabs: document.getElementById("category-tabs"),
    grid: document.getElementById("apps-grid"),
    empty: document.getElementById("empty-state"),
    totalViews: document.getElementById("total-views"),
    totalDownloads: document.getElementById("total-downloads"),
    totalApps: document.getElementById("total-apps"),
    dropZone: document.getElementById("drop-zone"),
    fileInput: document.getElementById("file-input"),
    scanResult: document.getElementById("scan-result"),
    modal: document.getElementById("url-modal"),
    modalAppName: document.getElementById("modal-app-name"),
    modalInput: document.getElementById("modal-url-input"),
    modalCancel: document.getElementById("modal-cancel"),
    modalSave: document.getElementById("modal-save"),
    toast: document.getElementById("toast"),
    year: document.getElementById("year")
  };

  const getCustomUrls = () => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); }
    catch { return {}; }
  };

  const saveCustomUrl = (id, url) => {
    const map = getCustomUrls();
    map[id] = url;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  };

  const showToast = (msg) => {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.add("hidden"), 2600);
  };

  const hideSplash = () => {
    els.splash.classList.add("splash-hide");
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 2) + " " + units[i];
  };

  const renderApps = () => {
    const customUrls = getCustomUrls();
    const q = searchQuery.trim().toLowerCase();
    const filtered = apps.filter((app) => {
      const matchCat = activeCategory === "All" || app.category === activeCategory;
      const matchQ =
        !q ||
        app.name.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        (app.description || "").toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    els.totalApps.textContent = String(apps.length);
    els.grid.innerHTML = "";

    if (filtered.length === 0) {
      els.empty.classList.remove("hidden");
      return;
    }
    els.empty.classList.add("hidden");

    filtered.forEach((app) => {
      const url = customUrls[app.id] || app.downloadUrl || "";
      const card = document.createElement("article");
      card.className = "app-card";
      card.innerHTML = `
        <div class="app-top">
          <div class="app-icon">${app.icon || app.name.slice(0, 2).toUpperCase()}</div>
          <div class="app-title-wrap">
            <h3>${app.name}</h3>
            <div class="app-version">${app.version} &bull; ${app.size}</div>
          </div>
        </div>
        <p class="app-desc">${app.description || ""}</p>
        <div class="app-meta">
          <span class="rating">&#9733; ${Number(app.rating).toFixed(1)}</span>
          <span class="badge-cat">${app.category}</span>
        </div>
        <div class="app-actions">
          <button class="btn btn-primary" data-action="download" data-id="${app.id}">
            ${url ? "Download" : "Download (No URL)"}
          </button>
          <button class="btn btn-secondary" data-action="set-url" data-id="${app.id}">
            Set URL
          </button>
        </div>
      `;
      els.grid.appendChild(card);
    });
  };

  const handleFile = (file) => {
    if (!file) return;
    const sizeText = formatBytes(file.size);
    els.scanResult.textContent = `Scanned "${file.name}" — Size: ${sizeText}`;
    els.scanResult.classList.remove("hidden");

    apps.unshift({
      id: "uploaded-" + Date.now(),
      name: file.name.replace(/\.(apk|zip|xapk|aab)$/i, ""),
      version: "Local File",
      category: "Uploaded",
      size: sizeText,
      rating: 5.0,
      icon: "UP",
      description: "Scanned locally in your browser. Use Set URL to attach a download link.",
      downloadUrl: ""
    });
    activeCategory = "Uploaded";
    Array.from(els.tabs.querySelectorAll(".tab")).forEach((btn) => {
      const active = btn.dataset.category === "Uploaded";
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    renderApps();
    showToast(`Added ${file.name} (${sizeText})`);
  };

  const openUrlModal = (appId) => {
    const app = apps.find((a) => a.id === appId);
    if (!app) return;
    editingAppId = appId;
    els.modalAppName.textContent = `${app.name} (${app.version})`;
    const customUrls = getCustomUrls();
    els.modalInput.value = customUrls[appId] || app.downloadUrl || "";
    els.modal.classList.remove("hidden");
    els.modalInput.focus();
  };

  const closeUrlModal = () => {
    editingAppId = null;
    els.modal.classList.add("hidden");
  };

  const init = async () => {
    if (els.year) els.year.textContent = String(new Date().getFullYear());
    els.skipSplash.addEventListener("click", hideSplash);
    setTimeout(hideSplash, 1700);

    try {
      const res = await fetch("apps.json");
      if (!res.ok) throw new Error("Failed to fetch apps.json");
      const data = await res.json();
      apps = Array.isArray(data.apps) ? data.apps : [];

      const views = Number(localStorage.getItem(VIEW_KEY) || data.stats?.baseViews || 1248) + 1;
      localStorage.setItem(VIEW_KEY, String(views));
      els.totalViews.textContent = views.toLocaleString();

      const downloads = Number(localStorage.getItem(DL_KEY) || data.stats?.baseDownloads || 892);
      els.totalDownloads.textContent = downloads.toLocaleString();
    } catch (err) {
      showToast("Could not load apps.json");
    }

    renderApps();

    els.search.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderApps();
    });

    els.tabs.addEventListener("click", (e) => {
      const btn = e.target.closest(".tab");
      if (!btn) return;
      activeCategory = btn.dataset.category;
      Array.from(els.tabs.querySelectorAll(".tab")).forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-selected", String(isActive));
      });
      renderApps();
    });

    els.grid.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const { action, id } = btn.dataset;
      if (action === "set-url") {
        openUrlModal(id);
      } else if (action === "download") {
        const app = apps.find((a) => a.id === id);
        const url = getCustomUrls()[id] || app?.downloadUrl;
        if (!url) {
          showToast("Set a download URL first.");
          openUrlModal(id);
          return;
        }
        const dl = Number(localStorage.getItem(DL_KEY) || 892) + 1;
        localStorage.setItem(DL_KEY, String(dl));
        els.totalDownloads.textContent = dl.toLocaleString();
        window.open(url, "_blank", "noopener,noreferrer");
      }
    });

    els.fileInput.addEventListener("change", (e) => handleFile(e.target.files?.[0]));
    ["dragenter", "dragover"].forEach((ev) => {
      els.dropZone.addEventListener(ev, (e) => {
        e.preventDefault();
        els.dropZone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((ev) => {
      els.dropZone.addEventListener(ev, (e) => {
        e.preventDefault();
        els.dropZone.classList.remove("dragover");
      });
    });
    els.dropZone.addEventListener("drop", (e) => handleFile(e.dataTransfer?.files?.[0]));

    els.modalCancel.addEventListener("click", closeUrlModal);
    els.modalSave.addEventListener("click", () => {
      if (!editingAppId) return;
      const val = els.modalInput.value.trim();
      if (val && !/^https?:\/\//i.test(val)) {
        showToast("Please enter a valid http(s) URL.");
        return;
      }
      saveCustomUrl(editingAppId, val);
      closeUrlModal();
      renderApps();
      showToast("Download URL saved.");
    });
  };

  document.addEventListener("DOMContentLoaded", init);
})();
