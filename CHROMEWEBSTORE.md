# Chrome Web Store Listing — SecureSessionSync

> Last Updated: 2026-07-16

## Store Listing

**Extension Name**
SecureSessionSync

**Short Description**
Sync browser sessions (cookies & local storage) across devices using Google Drive and password-based client-side encryption.

**Detailed Description**
SecureSessionSync is a privacy-first utility designed to sync your active browser session state—including session cookies and localStorage data—across multiple devices (e.g., your laptop and desktop). It keeps your sessions in sync securely using a client-side encrypted backup file saved directly in your personal Google Drive.

Key Features:
- Extracts and restores active session cookies and local storage data for target websites.
- Secures all data client-side before transmission using strong password-based encryption (AES-GCM 256).
- Integrates seamlessly with your personal Google Drive (via drive.file scope) for cross-device backup retrieval.
- Completely self-hosted: No database, no third-party servers, and no plaintext session data in transit or in the cloud.

How to Use:
1. Click the SecureSessionSync icon in your toolbar.
2. Connect the extension to your Google account using the "Connect Account" link (authenticates with Google Drive).
3. Set a Master Password to protect your session.
4. On Device 1 (Export): Select the tabs you want to backup, and click "Encrypt & Export to Drive".
5. On Device 2 (Import): Connect the same Google account, enter the same Master Password, select the backup file, and click "Import & Restore Session". Your tabs will open with their session state restored.

Privacy & Permissions:
We take your privacy seriously. All encryption and decryption happen entirely within your local browser sandbox. We only request the minimum required permissions to read active tab URLs, manage cookie state, and read/write synchronization backups inside a dedicated application scope on Google Drive.

**Category**
Developer Tools

**Single Purpose**
Securely synchronize browser session cookies and localStorage data across devices using password-encrypted files on Google Drive.

**Primary Language**
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `icons/icon128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 2 [RECOMMENDED] | 1280×800 or 640×400 | ⬜ Not created | |
| Small Promo Tile [RECOMMENDED] | 440×280 | ⬜ Not created | |

### Screenshot Notes
- **Screenshot 1**: Extension popup showing the Export tab with active tabs checklist, password entry, and "Encrypt & Export to Drive" button.
- **Screenshot 2**: Extension popup showing the Import & Restore tab listing available backups retrieved from Google Drive.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `cookies` | permissions | Required to read, write, and sync session and persistent cookies for target tabs. |
| `storage` | permissions | Required to temporarily store pending localStorage payloads before restoring them in target tabs on page load. |
| `identity` | permissions | Required to authenticate with the user's Google Account to access their Google Drive space. |
| `scripting` | permissions | Required to execute the content script that extracts and restores localStorage state in page contexts. |
| `activeTab` | permissions | Used to query active tab details upon user click action. |
| `<all_urls>` | host_permissions | Required to access cookies and execute scripting to sync session states across arbitrary web targets specified by active tabs. |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** Yes

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Authentication info | Yes | Yes | To authenticate with Google Drive via OAuth2. | No |
| Web history | Yes | Yes (Encrypted) | Syncs active tab URLs. Fully encrypted client-side. | No |
| Website content | Yes | Yes (Encrypted) | Syncs session cookies and localStorage. Fully encrypted client-side. | No |

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL**
`https://github.com/shafqat/SecureSessionSync#privacy-policy`

### Privacy Policy Content
SecureSessionSync does not collect, store, or transmit any personal data or session information to the developers or any third-party servers. All session data, including cookies and localStorage, is encrypted client-side in the user's browser sandbox using the AES-GCM 256 algorithm with a password provided by the user. The resulting encrypted payload is uploaded directly and exclusively to the user's own Google Drive account. The extension interacts only with files created by itself using the restricted `https://www.googleapis.com/auth/drive.file` OAuth scope.

## Developer Info

**Publisher Name**
SecureSessionSync Developer

**Contact Email**
shafqat@users.noreply.github.com

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.0.0 | 2026-07-16 | Initial refactored Manifest V3 release with fully async message passing. | Draft |

## Google Cloud Console Setup Instructions

To run the Google Drive authentication locally during development:
1. Go to the [Google Cloud Console](https://console.cloud.google.com).
2. Create a new project or select an existing one.
3. Search for and enable the **Google Drive API**.
4. Go to **APIs & Services** > **Credentials**.
5. Configure the **OAuth Consent Screen** (User Type: External/Internal, publish status: Testing). Add the `.../auth/drive.file` scope.
6. Under **Credentials**, click **Create Credentials** > **OAuth client ID**.
7. Set Application Type to **Chrome extension**.
8. In the **Item ID** field, enter your unpacked extension ID (obtained from `chrome://extensions` in developer mode).
9. Click **Create** and copy the generated **Client ID**.
10. Open `manifest.json` in the extension directory and replace the `"client_id"` placeholder value with your real client ID.
11. In `chrome://extensions`, click **Reload** on the SecureSessionSync card.
