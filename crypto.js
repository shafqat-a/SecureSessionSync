/**
 * Crypto Helper using Web Crypto API (PBKDF2 + AES-GCM 256)
 * No external dependencies required.
 */

// Helper to convert ArrayBuffer to Base64 string
function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Helper to convert Base64 string to ArrayBuffer
function base64ToBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Derive a CryptoKey from password and salt using PBKDF2
async function deriveKey(password, salt) {
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Encrypt a JavaScript object with a password
 * @param {Object} dataObj - The session data to encrypt
 * @param {string} password - The password to derive the key from
 * @returns {Promise<Object>} Object containing ciphertext, salt, and iv as Base64 strings
 */
async function encryptSession(dataObj, password) {
  try {
    const plainText = JSON.stringify(dataObj);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    
    const key = await deriveKey(password, salt);
    const encodedText = new TextEncoder().encode(plainText);
    
    const cipherBuffer = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv },
      key,
      encodedText
    );
    
    return {
      ciphertext: bufferToBase64(cipherBuffer),
      salt: bufferToBase64(salt),
      iv: bufferToBase64(iv),
      version: "1.0.0"
    };
  } catch (error) {
    console.error("Encryption failed:", error);
    throw new Error("Failed to encrypt session data.");
  }
}

/**
 * Decrypt a session payload with a password
 * @param {Object} encryptedPayload - Object containing ciphertext, salt, and iv as Base64 strings
 * @param {string} password - The password used for encryption
 * @returns {Promise<Object>} The decrypted JavaScript object
 */
async function decryptSession(encryptedPayload, password) {
  try {
    const { ciphertext, salt, iv } = encryptedPayload;
    if (!ciphertext || !salt || !iv) {
      throw new Error("Invalid encrypted payload structure.");
    }
    
    const cipherBuffer = base64ToBuffer(ciphertext);
    const saltBuffer = base64ToBuffer(salt);
    const ivBuffer = base64ToBuffer(iv);
    
    const key = await deriveKey(password, new Uint8Array(saltBuffer));
    
    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: new Uint8Array(ivBuffer) },
      key,
      cipherBuffer
    );
    
    const decryptedString = new TextDecoder().decode(decryptedBuffer);
    return JSON.parse(decryptedString);
  } catch (error) {
    console.error("Decryption failed:", error);
    throw new Error("Incorrect password or corrupted sync data.");
  }
}

// Make functions available globally in background worker and popup scopes
self.encryptSession = encryptSession;
self.decryptSession = decryptSession;
