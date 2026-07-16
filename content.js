/**
 * Content Script for SecureSessionSync
 * Runs at document_start in the context of web pages.
 * Handles automatic localStorage restoration and live session reading.
 */

// 1. Automatic Restore on Page Load (document_start)
(async function autoRestore() {
  try {
    const origin = window.location.origin;
    if (!origin || origin === "null") return;

    const storageKey = `pending_restore_${origin}`;
    
    // Read pending restore data from extension local storage
    const result = await chrome.storage.local.get(storageKey);
    const restoredData = result[storageKey];

    if (restoredData) {
      console.log(`[SecureSessionSync] Restoring localStorage for ${origin}`);
      
      // Clear current local storage and set restored key-values
      window.localStorage.clear();
      for (const [key, value] of Object.entries(restoredData)) {
        window.localStorage.setItem(key, value);
      }
      
      // Clean up the pending restore storage key
      await chrome.storage.local.remove(storageKey);
      console.log(`[SecureSessionSync] Successfully restored localStorage for ${origin}`);
    }
  } catch (error) {
    console.error("[SecureSessionSync] Error during auto-restore:", error);
  }
})();

// 2. Message Listener for Live Retrieval & Control
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getLocalStorage") {
    try {
      const data = {};
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        data[key] = window.localStorage.getItem(key);
      }
      sendResponse({ success: true, data: data });
    } catch (error) {
      console.error("[SecureSessionSync] Failed to read localStorage:", error);
      sendResponse({ success: false, error: error.message });
    }
    return true; // Keep message channel open for async response
  }
  
  if (request.action === "setLocalStorageLive") {
    try {
      window.localStorage.clear();
      for (const [key, value] of Object.entries(request.data || {})) {
        window.localStorage.setItem(key, value);
      }
      sendResponse({ success: true });
    } catch (error) {
      console.error("[SecureSessionSync] Failed to set localStorage live:", error);
      sendResponse({ success: false, error: error.message });
    }
    return true;
  }
});
