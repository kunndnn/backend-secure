# Secure Searchable Backend

A production-ready Node.js backend using Express and MongoDB with AES-256-GCM encryption and HMAC-blinded n-gram indexing for efficient substring search.

## Features
- **Field-Level Encryption**: Sensitive fields (name, email, SSN, etc.) are encrypted using AES-256-GCM.
- **Searchable Encryption**: Efficient substring search without decrypting data in the database.
- **Blinded Indexing**: Search tokens are HMAC-hashed, preventing leakage of plaintext even if the database is compromised.
- **Automated Workflow**: Mongoose plugin automates encryption/decryption and token generation.

## Setup Instructions

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Configure Environment**:
   Create a `.env` file based on `.env.example`.
   ```bash
   cp .env.example .env
   ```

3. **Run MongoDB Locally**:
   Ensure MongoDB is running at `mongodb://localhost:27017/secure_db`.

4. **Run Verification Script**:
   This script tests encryption, database privacy, and search functionality.
   ```bash
   npm run test:verify
   ```

5. **Start the API**:
   ```bash
   npm run start
   ```

## Security & Performance Explanations

### 1. Encryption Strategy (AES-256-GCM)
- **Randomized Encryption**: Every time a field is saved, a new 16-byte IV and a unique salt are generated. This ensures that the same plaintext results in different ciphertext (randomized), preventing frequency analysis attacks on the storage.
- **Authenticated Encryption**: GCM (Galois/Counter Mode) provides both confidentiality and data integrity (via Auth Tags). If someone tampers with the ciphertext in the database, decryption will fail.
- **Key Derivation**: We don't use the raw secret directly. We derive a unique key for each encryption operation using PBKDF2-SHA512.

### 2. Searchable Indexing (HMAC + N-Grams)
- **Problem**: Encrypted data is randomized, making standard `LIKE %query%` searches impossible.
- **Solution**: We break searchable text into small chunks called n-grams (e.g., "Abraham" -> ["abr", "bra", "rah", "aha", "ham"]). These n-grams are then hashed using **HMAC-SHA256** with a separate search secret.
- **Blinding**: An attacker seeing the tokens `[7a1b..., f8c2...]` cannot reverse them or know they represent "abr". They can only search for specific tokens if they know the secret and the text.
- **Multikey Indexing**: These tokens are stored in an array field (`_search_name`). MongoDB creates a "multikey index" on this array, allowing $O(\log N)$ search complexity instead of $O(N)$ full collection scans.

### 3. Frontend Decryption
While this backend handles server-side encryption for storage, true "End-to-End" security sometimes moves decryption to the client.
- **Mechanism**: The backend would send the encrypted string `salt:iv:authTag:cipher`.
- **Client implementation**: The frontend would use Web Crypto API or `crypto-js` with the shared user secret to perform the same `aes-256-gcm` decryption logic implemented in `src/utils/encryption.js`.

### 4. Security Trade-offs
- **Search vs Privacy**: By enabling search, we leak that certain records share common n-grams. While HMAC blinds the tokens, statistical analysis (frequency analysis) on token occurrences could theoretically reveal information if the dataset is massive and the secret is fixed across all records.
- **Storage**: Search tokens increase the document size. We limit n-grams to lengths 2 and 3 to balance search flexibility and storage.

## Example API Payloads

### Create User
**POST** `/api/users`
```json
{
  "name": "Jane Abraham",
  "email": "jane@example.com",
  "phoneNumber": "+123-456-7890",
  "ssn": "123-45-6789"
}
```

### Search Users
**GET** `/api/users/search?field=name&query=am`
```json
// Returns Jane Abraham because 'am' is an n-gram of 'Abraham'
[
  {
    "_id": "...",
    "name": "Jane Abraham",
    "email": "jane@example.com",
    "phoneNumber": "+123-456-7890",
    "ssn": "123-45-6789",
    "createdAt": "..."
  }
]
```
