/**
 * Extension Popup Logic
 * Connects the HTML interface elements to background tasks.
 */

document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const masterPasswordInput = document.getElementById("masterPassword");
  const togglePasswordBtn = document.getElementById("togglePasswordBtn");

  const tabExport = document.getElementById("tabExport");
  const tabImport = document.getElementById("tabImport");
  const panelExport = document.getElementById("panelExport");
  const panelImport = document.getElementById("panelImport");

  const tabList = document.getElementById("tabList");
  const selectAllTabsCheckbox = document.getElementById("selectAllTabs");
  const btnExport = document.getElementById("btnExport");

  const backupList = document.getElementById("backupList");
  const btnSelectFile = document.getElementById("btnSelectFile");
  const fileInput = document.getElementById("fileInput");
  const btnImport = document.getElementById("btnImport");

  const statusMessage = document.getElementById("statusMessage");
  const statusMsgIcon = statusMessage.querySelector(".status-msg-icon");
  const statusMsgText = statusMessage.querySelector(".status-msg-text");

  // State Variables
  let activeTabList = [];
  let selectedFileContent = null;

  // 1. Initialize Extension
  loadBrowserTabs();

  // 2. Tab Switching UI
  tabExport.addEventListener("click", () => {
    tabExport.classList.add("active");
    tabImport.classList.remove("active");
    panelExport.classList.add("active");
    panelImport.classList.remove("active");
    hideStatus();
  });

  tabImport.addEventListener("click", () => {
    tabImport.classList.add("active");
    tabExport.classList.remove("active");
    panelImport.classList.add("active");
    panelExport.classList.remove("active");
    hideStatus();
  });

  // 3. Password Toggle Visibility
  togglePasswordBtn.addEventListener("click", () => {
    const isPassword = masterPasswordInput.type === "password";
    masterPasswordInput.type = isPassword ? "text" : "password";
    togglePasswordBtn.querySelector("path").setAttribute(
      "d",
      isPassword
        ? "M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zm0-4.5C6.48 2.5 2 6.98 2 12s4.48 9.5 10 9.5 10-4.48 10-9.5-4.48-9.5-10-9.5zm0 16.5c-3.86 0-7-3.14-7-7s3.14-7 7-7 7 3.14 7 7-3.14 7-7 7z"
        : "M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"
    );
  });

  // 4. Load Active Browser Tabs
  async function loadBrowserTabs() {
    tabList.innerHTML = '<div class="placeholder-text">Scanning active tabs...</div>';
    try {
      const tabs = await chrome.tabs.query({ windowType: "normal" });
      activeTabList = tabs.filter(tab => tab.url && (tab.url.startsWith("http://") || tab.url.startsWith("https://")));

      if (activeTabList.length === 0) {
        tabList.innerHTML = '<div class="placeholder-text">No active web pages open.</div>';
        return;
      }

      tabList.innerHTML = "";
      activeTabList.forEach(tab => {
        const item = document.createElement("div");
        item.className = "tab-item selected";
        item.dataset.tabId = tab.id;

        const iconUrl = tab.favIconUrl || "icons/icon16.png";

        item.innerHTML = `
          <label class="custom-checkbox">
            <input type="checkbox" checked value="${tab.id}">
            <span class="checkbox-box"></span>
          </label>
          <img src="${iconUrl}" width="16" height="16" style="border-radius:2px; object-fit:contain;" onerror="this.src='icons/icon16.png'">
          <div class="tab-details">
            <div class="tab-title">${escapeHtml(tab.title)}</div>
            <div class="tab-url">${escapeHtml(tab.url)}</div>
          </div>
        `;

        const checkbox = item.querySelector("input");
        checkbox.addEventListener("change", () => {
          if (checkbox.checked) {
            item.classList.add("selected");
          } else {
            item.classList.remove("selected");
            selectAllTabsCheckbox.checked = false;
          }
        });

        item.addEventListener("click", (e) => {
          if (e.target.tagName !== "INPUT" && e.target.tagName !== "SPAN" && !e.target.classList.contains("custom-checkbox")) {
            checkbox.checked = !checkbox.checked;
            checkbox.dispatchEvent(new Event("change"));
          }
        });

        tabList.appendChild(item);
      });
    } catch (err) {
      console.error("[SecureSessionSync] Failed to query tabs:", err);
      tabList.innerHTML = '<div class="placeholder-text">Error loading tabs.</div>';
    }
  }

  // Select all tabs checkbox handler
  selectAllTabsCheckbox.addEventListener("change", () => {
    const isChecked = selectAllTabsCheckbox.checked;
    const items = tabList.querySelectorAll(".tab-item");
    items.forEach(item => {
      const cb = item.querySelector("input");
      cb.checked = isChecked;
      if (isChecked) {
        item.classList.add("selected");
      } else {
        item.classList.remove("selected");
      }
    });
  });

  // 5. File Selection for Import
  btnSelectFile.addEventListener("click", () => {
    fileInput.click();
  });

  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      selectedFileContent = ev.target.result;
      const sizeKb = (file.size / 1024).toFixed(1);
      backupList.innerHTML = `
        <div class="backup-item selected">
          <svg viewBox="0 0 24 24" width="18" height="18" style="color:var(--accent-color); flex-shrink:0;">
            <path fill="currentColor" d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
          </svg>
          <div class="backup-details">
            <div class="backup-name">${escapeHtml(file.name)}</div>
            <div class="backup-date">${sizeKb} KB</div>
          </div>
        </div>`;
      showStatus(`Selected: ${file.name}`, "info");
    };
    reader.onerror = () => {
      showStatus("Failed to read the selected file.", "error");
    };
    reader.readAsText(file);
  });

  // 6. Export Sessions Handler
  btnExport.addEventListener("click", async () => {
    const password = masterPasswordInput.value;
    if (!password) {
      showStatus("Please enter a master password to encrypt your session.", "error");
      masterPasswordInput.focus();
      return;
    }

    const checkedCheckboxes = tabList.querySelectorAll(".tab-item input:checked");
    const selectedTabIds = Array.from(checkedCheckboxes).map(cb => parseInt(cb.value));

    if (selectedTabIds.length === 0) {
      showStatus("Please select at least one tab to export.", "error");
      return;
    }

    const selectedTabs = activeTabList.filter(tab => selectedTabIds.includes(tab.id));

    setLoadingState(true, btnExport, "Encrypting & Exporting...");
    showStatus("Encrypting session state...", "info");

    try {
      const response = await chrome.runtime.sendMessage({
        action: "exportSession",
        password: password,
        selectedTabs: selectedTabs
      });
      setLoadingState(false, btnExport, "Encrypt & Export to File");
      if (response && response.success) {
        // Trigger file download
        const blob = new Blob([response.payload], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = response.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showStatus("Session encrypted and exported successfully!", "success");
      } else {
        showStatus(response?.error || "Export failed.", "error");
      }
    } catch (err) {
      setLoadingState(false, btnExport, "Encrypt & Export to File");
      showStatus(err.message || "Export failed.", "error");
    }
  });

  // 7. Import / Restore Session Handler
  btnImport.addEventListener("click", async () => {
    const password = masterPasswordInput.value;
    if (!password) {
      showStatus("Please enter the master password to decrypt the session.", "error");
      masterPasswordInput.focus();
      return;
    }

    if (!selectedFileContent) {
      showStatus("Please select a backup file to import.", "error");
      return;
    }

    setLoadingState(true, btnImport, "Decrypting & Restoring...");
    showStatus("Restoring session state...", "info");

    try {
      const response = await chrome.runtime.sendMessage({
        action: "importSession",
        fileContent: selectedFileContent,
        password: password
      });
      setLoadingState(false, btnImport, "Import & Restore Session");
      if (response && response.success) {
        showStatus("Session restored successfully!", "success");
      } else {
        showStatus(response?.error || "Import failed. Check password.", "error");
      }
    } catch (err) {
      setLoadingState(false, btnImport, "Import & Restore Session");
      showStatus(err.message || "Import failed.", "error");
    }
  });

  // Helper functions
  function setLoadingState(isLoading, button, text) {
    button.disabled = isLoading;
    if (isLoading) {
      button.innerHTML = `<span class="status-dot connected spinning" style="display:inline-block; margin-right:6px;"></span> ${text}`;
    } else {
      if (button.id === "btnExport") {
        button.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg> ${text}`;
      } else {
        button.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM12 9l5 5h-3v4h-4v-4H7l5-5z"/></svg> ${text}`;
      }
    }
  }

  function showStatus(text, type = "info") {
    statusMessage.className = `status-msg ${type}`;
    statusMsgText.textContent = text;

    if (type === "error") {
      statusMsgIcon.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-12S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`;
    } else if (type === "success") {
      statusMsgIcon.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-12S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>`;
    } else {
      statusMsgIcon.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M11 17h2v-6h-2v6zm1-15C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zM11 9h2V7h-2v2z"/></svg>`;
    }
  }

  function hideStatus() {
    statusMessage.className = "status-msg hidden";
  }

  function escapeHtml(str) {
    if (!str) return "";
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
});
