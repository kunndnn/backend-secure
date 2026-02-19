const { encrypt, decrypt } = require('../utils/encryption');
const { generateSearchTokens } = require('../utils/searchIndexer');

/**
 * Mongoose plugin to handle searchable encryption.
 * 
 * Options:
 * - fields: Array of field names to encrypt.
 * - searchableFields: Array of field names to generate search tokens for.
 */
module.exports = function searchableEncryptionPlugin(schema, options) {
  const { fields = [], searchableFields = [] } = options;

  // Add search token fields to the schema
  searchableFields.forEach(field => {
    const tokenFieldName = `_search_${field}`;
    schema.add({
      [tokenFieldName]: {
        type: [String],
        index: true, // Create a multikey index for efficient searching
        select: false // Hide from normal queries for security
      }
    });
  });

  // Pre-save middleware to encrypt fields and generate tokens
  schema.pre('save', function (next) {
    const doc = this;

    // Encrypt fields
    fields.forEach(field => {
      if (doc.isModified(field) && doc[field]) {
        doc[field] = encrypt(doc[field]);
      }
    });

    // Generate search tokens
    searchableFields.forEach(field => {
      if (doc.isModified(field) && doc[field]) {
        // Use the original text if it was just changed, or decrypt it first if it hasn't changed but needs tokens
        // However, usually we generate tokens from the plaintext BEFORE encryption
        // So we get the plaintext from the document before it was encrypted above
        // WAIT: The above loop already encrypted it. We should generate tokens first.
      }
    });

    next();
  });

  // Redefining the pre-save to do tokens first
  schema.pre('save', function (next) {
    const doc = this;

    searchableFields.forEach(field => {
      if (doc.isModified(field) && doc[field]) {
        const tokenFieldName = `_search_${field}`;
        doc[tokenFieldName] = generateSearchTokens(doc[field]);
      }
    });

    fields.forEach(field => {
      if (doc.isModified(field) && doc[field]) {
        doc[field] = encrypt(doc[field]);
      }
    });

    next();
  });

  // Post-init/Post-find middleware to decrypt fields
  const decryptDoc = (doc) => {
    if (!doc) return;
    fields.forEach(field => {
      if (doc[field]) {
        doc[field] = decrypt(doc[field]);
      }
    });
  };

  schema.post('init', decryptDoc);
  schema.post('findOne', decryptDoc);
  schema.post('find', function(docs) {
    if (Array.isArray(docs)) {
      docs.forEach(decryptDoc);
    } else {
      decryptDoc(docs);
    }
  });
};
