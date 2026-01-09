const mongoose = require('mongoose');

// Test database URI
const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/school_management_test';

// Connect to test database before all tests
beforeAll(async () => {
    await mongoose.connect(TEST_MONGO_URI);
});

// Clean up collections after each test
afterEach(async () => {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
        await collections[key].deleteMany({});
    }
});

// Disconnect after all tests
afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
});
