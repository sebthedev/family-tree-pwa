# Private Family Archive PWA

Static Progressive Web App shell for an end-to-end encrypted archive.

- All archive records, text, and embedded thumbnails are encrypted offline using **PBKDF2-SHA256 (600,000 iterations)** and **AES-256-GCM** before commit.
- No plaintext personal data is stored in this repository.
- Decryption runs strictly in-browser via the Web Crypto API (`crypto.subtle`).
