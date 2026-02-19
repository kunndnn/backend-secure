require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  mongodbUri: process.env.MONGODB_URI,
  encryptionSecret: process.env.ENCRYPTION_SECRET,
  searchIndexSecret: process.env.SEARCH_INDEX_SECRET,
};
