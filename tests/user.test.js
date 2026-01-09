const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

// Import models
const User = require('../managers/entities/user/User.mongoModel');
const School = require('../managers/entities/school/School.mongoModel');

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/school_management_test';
const LONG_TOKEN_SECRET = 'test-long-token-secret';

describe('User Manager Tests', () => {

    beforeAll(async () => {
        await mongoose.connect(TEST_MONGO_URI);
    });

    afterEach(async () => {
        await User.deleteMany({});
        await School.deleteMany({});
    });

    afterAll(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
    });

    describe('User Registration', () => {
        it('should create a superadmin user successfully', async () => {
            const userData = {
                username: 'superadmin',
                email: 'superadmin@test.com',
                password: 'password123',
                role: 'superadmin'
            };

            const user = new User(userData);
            await user.save();

            expect(user._id).toBeDefined();
            expect(user.username).toBe(userData.username);
            expect(user.email).toBe(userData.email);
            expect(user.role).toBe('superadmin');
            expect(user.isActive).toBe(true);
        });

        it('should hash password on save', async () => {
            const userData = {
                username: 'testuser',
                email: 'test@test.com',
                password: 'password123',
                role: 'superadmin'
            };

            const user = new User(userData);
            await user.save();

            expect(user.password).not.toBe(userData.password);
            const isMatch = await bcrypt.compare(userData.password, user.password);
            expect(isMatch).toBe(true);
        });

        it('should fail with duplicate email', async () => {
            const userData = {
                username: 'user1',
                email: 'duplicate@test.com',
                password: 'password123',
                role: 'superadmin'
            };

            await new User(userData).save();

            const duplicateUser = new User({
                ...userData,
                username: 'user2'
            });

            await expect(duplicateUser.save()).rejects.toThrow();
        });

        it('should fail with duplicate username', async () => {
            const userData = {
                username: 'duplicateuser',
                email: 'email1@test.com',
                password: 'password123',
                role: 'superadmin'
            };

            await new User(userData).save();

            const duplicateUser = new User({
                ...userData,
                email: 'email2@test.com'
            });

            await expect(duplicateUser.save()).rejects.toThrow();
        });

        it('should create school_admin with school assignment', async () => {
            const school = await new School({
                name: 'Test School',
                address: { city: 'Test City' }
            }).save();

            const userData = {
                username: 'schooladmin',
                email: 'schooladmin@test.com',
                password: 'password123',
                role: 'school_admin',
                school: school._id
            };

            const user = new User(userData);
            await user.save();

            expect(user.role).toBe('school_admin');
            expect(user.school.toString()).toBe(school._id.toString());
        });
    });

    describe('Password Comparison', () => {
        it('should return true for correct password', async () => {
            const user = new User({
                username: 'testuser',
                email: 'test@test.com',
                password: 'correctpassword',
                role: 'superadmin'
            });
            await user.save();

            const isMatch = await user.comparePassword('correctpassword');
            expect(isMatch).toBe(true);
        });

        it('should return false for incorrect password', async () => {
            const user = new User({
                username: 'testuser',
                email: 'test@test.com',
                password: 'correctpassword',
                role: 'superadmin'
            });
            await user.save();

            const isMatch = await user.comparePassword('wrongpassword');
            expect(isMatch).toBe(false);
        });
    });

    describe('toSafeObject Method', () => {
        it('should return user object without password', async () => {
            const user = new User({
                username: 'testuser',
                email: 'test@test.com',
                password: 'password123',
                role: 'superadmin'
            });
            await user.save();

            const safeObj = user.toSafeObject();

            expect(safeObj.username).toBe('testuser');
            expect(safeObj.email).toBe('test@test.com');
            expect(safeObj.password).toBeUndefined();
        });
    });

    describe('User Role Validation', () => {
        it('should only accept valid roles', async () => {
            const invalidUser = new User({
                username: 'testuser',
                email: 'test@test.com',
                password: 'password123',
                role: 'invalid_role'
            });

            await expect(invalidUser.save()).rejects.toThrow();
        });

        it('should accept superadmin role', async () => {
            const user = new User({
                username: 'testuser',
                email: 'test@test.com',
                password: 'password123',
                role: 'superadmin'
            });

            await user.save();
            expect(user.role).toBe('superadmin');
        });

        it('should accept school_admin role', async () => {
            const user = new User({
                username: 'testuser',
                email: 'test@test.com',
                password: 'password123',
                role: 'school_admin'
            });

            await user.save();
            expect(user.role).toBe('school_admin');
        });
    });
});
