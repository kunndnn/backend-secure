const mongoose = require('mongoose');
const searchableEncryptionPlugin = require('../plugins/searchableEncryption');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  phoneNumber: {
    type: String,
    required: true
  },
  ssn: { // Sensitive social security number
    type: String,
    required: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Apply the searchable encryption plugin
// We want to encrypt all sensitive fields
// And we want 'name' and 'phoneNumber' to be searchable
userSchema.plugin(searchableEncryptionPlugin, {
  fields: ['name', 'email', 'phoneNumber', 'ssn'],
  searchableFields: ['name', 'email', 'phoneNumber']
});

module.exports = mongoose.model('User', userSchema);
