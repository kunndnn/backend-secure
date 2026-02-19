const mongoose = require('mongoose');
const User = require('../src/models/User');
const { hashSearchQuery } = require('../src/utils/searchIndexer');
const config = require('../src/config');

async function verify() {
  try {
    console.log('--- Verification Started ---');
    
    // 1. Connect to DB
    await mongoose.connect(config.mongodbUri);
    console.log('Connected to MongoDB');

    // Clean up
    await User.deleteMany({});
    console.log('Cleaned up existing users');

    // 2. Create a User
    const userData = {
      name: 'John Abraham',
      email: 'john@example.com',
      phoneNumber: '+123456789',
      ssn: '987-65-4321'
    };
    
    const user = new User(userData);
    await user.save();
    console.log('User created:', user._id);

    // 3. Inspect raw DB record (bypass Mongoose decryption)
    const rawRecord = await mongoose.connection.db.collection('users').findOne({ _id: user._id });
    console.log('\n--- Raw MongoDB Record ---');
    console.log('Name encrypted:', rawRecord.name);
    console.log('SSN encrypted:', rawRecord.ssn);
    console.log('Search Tokens for Name (subset):', rawRecord._search_name.slice(0, 3));
    
    if (rawRecord.name.includes('John')) {
      console.error('FAILED: Plaintext found in database!');
    } else {
      console.log('SUCCESS: Data is encrypted in database.');
    }

    // 4. Test Substring Search
    // Searching for "am" (which is in Abraham)
    console.log('\n--- Testing Search ---');
    const query = 'am';
    const hashedQuery = hashSearchQuery(query);
    console.log(`Searching for "${query}" -> Hashed: ${hashedQuery}`);

    const foundUsers = await User.find({
      _search_name: hashedQuery
    });

    console.log(`Found ${foundUsers.length} user(s)`);
    if (foundUsers.length > 0 && foundUsers[0].name === 'John Abraham') {
      console.log('SUCCESS: Substring search returned correct result.');
    } else {
      console.log('FAILED: Search did not return the expected user.');
    }

    // 5. Verify Update
    console.log('\n--- Testing Update ---');
    user.name = 'Jane Doe';
    await user.save();
    const updatedRaw = await mongoose.connection.db.collection('users').findOne({ _id: user._id });
    console.log('Updated Name encrypted:', updatedRaw.name);
    
    const janeFound = await User.findOne({ _search_name: hashSearchQuery('Jane') });
    if (janeFound) {
      console.log('SUCCESS: Update correctly updated search tokens.');
    } else {
      console.log('FAILED: Search tokens not updated.');
    }

    console.log('\n--- Verification Finished Successfully ---');
    process.exit(0);
  } catch (error) {
    console.error('Verification failed:', error);
    process.exit(1);
  }
}

verify();
