/**
 * Background Service Worker
 * Coordinates cookies retrieval, storage injection, encryption, and file export/import.
 */

// Import helper scripts
importScripts("crypto.js");

// Construct standard URL from cookie properties for chrome.cookies.set
function getCookieUrl(cookie) {
  let domain = cookie.domain;
  if (domain.startsWith(".")) {
    domain = domain.substring(1);
  }
  const scheme = cookie.secure ? "https://" : "http://";
  return scheme + domain + cookie.path;
}

// Safely restore a single cookie
async function restoreCookie(cookie) {
  const details = {
    url: getCookieUrl(cookie),
    name: cookie.name,
    value: cookie.value,
    path: cookie.path,
    secure: cookie.secure,
    httpOnly: cookie.httpOnly,
    sameSite: cookie.sameSite,
    storeId: cookie.storeId
  };

  if (!cookie.hostOnly) {
    details.domain = cookie.domain;
  }

  if (cookie.expirationDate !== undefined && !cookie.session) {
    details.expirationDate = cookie.expirationDate;
  }

  if (cookie.partitionKey) {
    details.partitionKey = cookie.partitionKey;
  }

  try {
    const result = await chrome.cookies.set(details);
    return result;
  } catch (err) {
    console.warn(`[SecureSessionSync] Cookie restore warning (${cookie.name}):`, err.message);
    return null;
  }
}

// Helper to get cookies for a given URL
async function getCookiesForUrl(url) {
  try {
    const cookies = await chrome.cookies.getAll({ url: url });
    return cookies || [];
  } catch (err) {
    console.error("[SecureSessionSync] Error fetching cookies:", err.message);
    return [];
  }
}

// Message Router
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message.action === "exportSession") {
        const result = await handleExport(message.password, message.selectedTabs);
        sendResponse({ success: true, payload: result.payload, filename: result.filename });
      } else if (message.action === "importSession") {
        await handleImport(message.fileContent, message.password);
        sendResponse({ success: true });
      } else {
        sendResponse({ success: false, error: `Unknown action: ${message.action}` });
      }
    } catch (err) {
      console.error(`[SecureSessionSync] Error handling action ${message.action}:`, err);
      sendResponse({ success: false, error: err.message || "An unexpected error occurred." });
    }
  })();
  return true; // Keep message channel open for async response
});

// Orchestrate the full export process
async function handleExport(password, selectedTabs) {
  const sessionData = {
    timestamp: new Date().toISOString(),
    tabs: []
  };

  for (const tab of selectedTabs) {
    // 1. Get cookies for this tab URL
    const cookies = await getCookiesForUrl(tab.url);

    // 2. Get localStorage from content script
    let localStorageData = {};
    try {
      const response = await chrome.tabs.sendMessage(tab.id, { action: "getLocalStorage" });
      if (response && response.success) {
        localStorageData = response.data;
      }
    } catch (e) {
      console.warn(`[SecureSessionSync] Could not read localStorage for tab ${tab.url}:`, e.message);
    }

    sessionData.tabs.push({
      url: tab.url,
      title: tab.title,
      cookies: cookies,
      localStorage: localStorageData
    });
  }

  // 3. Encrypt session data
  const encryptedPayload = await encryptSession(sessionData, password);

  // 4. Generate filename
  const dateStr = new Date().toISOString().replace(/T/, "_").replace(/\..+/, "").replace(/:/g, "-");
  const filename = `securesessionsync_${dateStr}.json.enc`;

  return { payload: JSON.stringify(encryptedPayload), filename: filename };
}

// Orchestrate the full import/restore process
async function handleImport(fileContent, password) {
  // 1. Parse and decrypt the session data
  const encryptedPayload = JSON.parse(fileContent);
  const sessionData = await decryptSession(encryptedPayload, password);
  if (!sessionData || !sessionData.tabs) {
    throw new Error("Invalid decrypted session format.");
  }

  // 2. Restore each tab's state
  for (const tab of sessionData.tabs) {
    // A. Restore cookies
    if (tab.cookies && Array.isArray(tab.cookies)) {
      for (const cookie of tab.cookies) {
        await restoreCookie(cookie);
      }
    }

    // B. Save localStorage to chrome.storage.local for auto-restore by content.js
    if (tab.localStorage && Object.keys(tab.localStorage).length > 0) {
      try {
        const urlObj = new URL(tab.url);
        const origin = urlObj.origin;
        if (origin && origin !== "null") {
          const storageKey = `pending_restore_${origin}`;
          await chrome.storage.local.set({ [storageKey]: tab.localStorage });
        }
      } catch (err) {
        console.error("[SecureSessionSync] Failed to queue localStorage restore:", err);
      }
    }

    // C. Open tab
    try {
      await chrome.tabs.create({ url: tab.url, active: false });
    } catch (err) {
      console.error("[SecureSessionSync] Failed to open tab:", err.message);
    }
  }
}
