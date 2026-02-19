const crypto = require('crypto');
const config = require('../config');

/**
 * Generates n-grams for a given text.
 * For "apple" and n=3: ["app", "ppl", "ple"]
 */
const generateNGrams = (text, n = 3) => {
  if (!text || text.length < n) return [text.toLowerCase()];
  
  const result = [];
  const normalized = text.toLowerCase();
  for (let i = 0; i <= normalized.length - n; i++) {
    result.push(normalized.substring(i, i + n));
  }
  return result;
};

/**
 * Hashes a token using HMAC-SHA256 with the search secret.
 * This makes the tokens "blind" to attackers who don't have the secret.
 * 
 * OPTIMIZATION: We truncate the hash to 16 characters (8 bytes) to save 
 * massive disk space while maintaining very high collision resistance for index tokens.
 */
const hashToken = (token) => {
  const fullHash = crypto
    .createHmac('sha256', config.searchIndexSecret)
    .update(token)
    .digest('hex');
  
  return fullHash.substring(0, 16);
};

/**
 * Generates an array of blinded tokens for a text.
 * 
 * OPTIMIZATION: Using only 3-grams to strike a balance between 
 * substring search flexibility and index storage size.
 */
const generateSearchTokens = (text) => {
  if (!text) return [];
  
  const allGrams = generateNGrams(text, 3);
  return [...new Set(allGrams)].map(hashToken);
};

/**
 * Hashes a search query using the same HMAC logic.
 */
const hashSearchQuery = (query) => {
  if (!query) return null;
  const normalized = query.toLowerCase();
  // Search for the first 3 chars if the query is long, or match the exact short query
  const term = normalized.length >= 3 ? normalized.substring(0, 3) : normalized;
  return hashToken(term);
};

module.exports = {
  generateSearchTokens,
  hashSearchQuery
};
