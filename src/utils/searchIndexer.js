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
 */
const hashToken = (token) => {
  return crypto
    .createHmac('sha256', config.searchIndexSecret)
    .update(token)
    .digest('hex');
};

/**
 * Generates an array of blinded tokens for a text.
 * This is used to populate the searchable index field.
 */
const generateSearchTokens = (text) => {
  if (!text) return [];
  
  // Create n-grams of size 2, 3, and 4 to support various substring lengths
  const grams2 = generateNGrams(text, 2);
  const grams3 = generateNGrams(text, 3);
  
  // Combine all grams and hash them
  const allGrams = [...new Set([...grams2, ...grams3])];
  return allGrams.map(hashToken);
};

/**
 * Hashes a search query using the same HMAC logic.
 * If query is "am", we hash "am" and look for it in the tokens array.
 */
const hashSearchQuery = (query) => {
  if (!query) return null;
  return hashToken(query.toLowerCase());
};

module.exports = {
  generateSearchTokens,
  hashSearchQuery
};
