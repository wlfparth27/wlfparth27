# Avaran — Zero-Knowledge Vault Prototype

Status: presentation prototype complete; production architecture and security hardening are not complete.

[Avaran repository](https://github.com/wlfparth27/avaran) (private)

Avaran explores a zero-knowledge file-vault model in which files and identifying metadata are encrypted on the client before they reach storage. I led the cryptography work on the project.

## Implemented in the prototype

- Browser-side file encryption and decryption using the Web Crypto API.
- PBKDF2-HMAC-SHA256 with 600,000 iterations for demo key derivation, and AES-256-GCM for authenticated encryption.
- A fresh 16-byte salt and 12-byte IV per encrypted object.
- Filename and MIME type inside the encrypted payload.
- Authentication failure for an incorrect passphrase or modified ciphertext.
- Local semantic search in a browser Web Worker over six built-in sample records using MiniLM embeddings.

## Explicit limits

The storage bucket is simulated in browser memory; there is no server, S3 integration, or network upload. Objects disappear on refresh. The encryption demo is one-shot, limited to 25 MB, and does not yet support importing a downloaded object back into the UI.

PBKDF2 is used for the browser demo, not as a final production KDF. Argon2id remains to be evaluated with a vetted implementation. Semantic search uses sample data only; the index is not persisted or encrypted, and the model/runtime supply chain has not been independently audited.

This is a completed presentation prototype, not an audited or production-ready vault. Do not use it to store sensitive files.

See the [live vault demo guide](https://github.com/wlfparth27/avaran/blob/main/docs/demo/README.md) and [semantic-search demo notes](https://github.com/wlfparth27/avaran/blob/main/docs/demo/SEMANTIC_SEARCH.md) for the implementation details.
