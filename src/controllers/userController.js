const User = require('../models/User');
const { hashSearchQuery } = require('../utils/searchIndexer');

/**
 * Create a new record.
 * Mongoose plugin handles encryption and token generation.
 */
exports.createRecord = async (req, res) => {
  try {
    const user = new User(req.body);
    await user.save();
    res.status(201).json(user);
  } catch (error) {
    console.log({error})
    res.status(400).json({ error: error.message });
  }
};

/**
 * Get a single record by ID.
 * Mongoose plugin handles decryption on find.
 */
exports.getRecord = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * Search records using substring search on encrypted fields.
 * This uses the blinded tokens stored in _search_ fields.
 */
exports.searchRecords = async (req, res) => {
  try {
    const { field, query } = req.query;
    
    if (!field || !query) {
      return res.status(400).json({ error: 'Field and query parameters are required' });
    }

    // Ensure the field is searchable
    const searchableFields = ['name', 'phoneNumber'];
    if (!searchableFields.includes(field)) {
      return res.status(400).json({ error: `Field '${field}' is not searchable` });
    }

    // Hash the query using the same HMAC logic
    const hashedQuery = hashSearchQuery(query);
    const tokenFieldName = `_search_${field}`;

    // Perform the search using the hashed token
    const results = await User.find({
      [tokenFieldName]: hashedQuery
    });

    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * Update a record.
 * Mongoose plugin handles re-encryption and token updates.
 */
exports.updateRecord = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    Object.assign(user, req.body);
    await user.save();
    
    res.json(user);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Delete a record.
 */
exports.deleteRecord = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
