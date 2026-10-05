# SecureSessionSync

Move a logged-in browser session to another Chrome profile without typing the password again. Pick the tabs, enter a passphrase, and the extension downloads one encrypted file. On the other machine, open that file with the same passphrase. Cookies and `localStorage` are restored and the tabs open.

Nothing is uploaded. You move `securesessionsync_<date>.json.enc` yourself: a USB stick, a password manager, your own cloud folder, or whatever you already trust. Encryption happens in the browser with PBKDF2 and AES-GCM 256 before the file is written.

This build is **local file mode**. The popup says so. Google Drive upload is described in `agents.md` and `CHROMEWEBSTORE.md` and is not part of this version.

## Install

There is no build step. Chrome, Manifest V3.

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. **Load unpacked** and choose this folder.
4. Pin **SecureSessionSync**.

Reload the card on that page after you change the source.

## Export a session

1. Open the sites you want to carry over. Only `http` and `https` tabs are listed.
2. Click the extension icon.
3. Enter a passphrase. This is the only key. It is not stored.
4. Leave the tabs you want checked. **All** is on by default.
5. Click **Encrypt & Export to File**.

The download looks like this:

```json
{
  "ciphertext": "<base64>",
  "salt": "<base64>",
  "iv": "<base64>",
  "version": "1.0.0"
}
```

Inside the ciphertext, after decryption, the payload is:

```json
{
  "timestamp": "2026-07-16T12:00:00.000Z",
  "tabs": [
    {
      "url": "https://example.com/app",
      "title": "Example",
      "cookies": [],
      "localStorage": { "token": "..." }
    }
  ]
}
```

`cookies` is the array returned by `chrome.cookies.getAll` for that tab's URL.

## Restore it

1. Load the same unpacked extension on the other Chrome profile.
2. Open the popup, choose **Import & Restore**, and enter the same passphrase.
3. **Select Backup File** and pick the `.json.enc` file.
4. Click **Import & Restore Session**.

For each tab the extension writes cookies with `chrome.cookies.set`, stashes `localStorage` under `pending_restore_<origin>`, and opens the URL. A content script running at `document_start` copies that stash into `localStorage` and then deletes it.

A wrong passphrase fails with `Incorrect password or corrupted sync data.`

## What is included

| Included | Left behind |
|---|---|
| Cookies visible to `chrome.cookies.getAll` for the tab URL | `sessionStorage` |
| `localStorage` for those tabs | IndexedDB, Cache Storage, service-worker state |
| Tab URL and title | Other windows you did not select |

Cookie writes that Chrome rejects are skipped and logged. A tab whose content script cannot run still exports its cookies, with empty `localStorage`.

## Crypto, if you want to reuse it

`crypto.js` is a classic script. The service worker loads it with `importScripts("crypto.js")`. There is no npm package. The functions on `self` are `encryptSession` and `decryptSession`.

```js
importScripts("crypto.js");

const file = await encryptSession(
  {
    timestamp: new Date().toISOString(),
    tabs: [{ url: "https://example.com/", title: "Example", cookies: [], localStorage: { a: "1" } }]
  },
  "correct horse battery staple"
);

const session = await decryptSession(file, "correct horse battery staple");
```

The key is PBKDF2-HMAC-SHA-256, 100,000 iterations, a random 16-byte salt, then AES-GCM with a 256-bit key and a random 12-byte IV. Salt, IV, and ciphertext are Base64. A tampered blob or a wrong passphrase throws. The passphrase never goes into the file.

`encryptSession` and `decryptSession` only touch `crypto.subtle`. They do not read cookies. Cookie and storage collection lives in `background.js` (`handleExport`, `handleImport`) and `content.js`.

## Permissions

| Permission | Why |
|---|---|
| `cookies` | Read cookies on export, write them on import |
| `storage` | Hold `localStorage` until the restored tab loads |
| `scripting` | Declared for page scripts |
| `activeTab` | Declared for the toolbar action |
| `<all_urls>` | Cookies and `localStorage` for the tabs you select |

The popup loads Inter from Google Fonts. Session bytes are not sent there. The extension makes no other network call.

## Files

| File | Role |
|---|---|
| `manifest.json` | Manifest V3, version 1.0.0 |
| `popup.html`, `popup.js` | Passphrase, tab list, file download and file picker |
| `background.js` | Collect cookies, encrypt, decrypt, restore |
| `content.js` | Read `localStorage`, apply a pending restore |
| `crypto.js` | PBKDF2 and AES-GCM |

This repository does not yet include a license file.
