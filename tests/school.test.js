const mongoose = require('mongoose');
const School = require('../managers/entities/school/School.mongoModel');

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/school_management_test';

describe('School Manager Tests', () => {

    beforeAll(async () => {
        await mongoose.connect(TEST_MONGO_URI);
    });

    afterEach(async () => {
        await School.deleteMany({});
    });

    afterAll(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
    });

    describe('School Creation', () => {
        it('should create a school successfully', async () => {
            const schoolData = {
                name: 'Test School',
                address: {
                    street: '123 Main St',
                    city: 'Test City',
                    state: 'TS',
                    zipCode: '12345',
                    country: 'USA'
                },
                phone: '555-0123',
                email: 'info@testschool.edu',
                website: 'https://testschool.edu',
                establishedYear: 2000,
                description: 'A test school for testing purposes'
            };

            const school = new School(schoolData);
            await school.save();

            expect(school._id).toBeDefined();
            expect(school.name).toBe(schoolData.name);
            expect(school.address.city).toBe(schoolData.address.city);
            expect(school.isActive).toBe(true);
        });

        it('should fail without required name field', async () => {
            const school = new School({
                address: { city: 'Test City' }
            });

            await expect(school.save()).rejects.toThrow();
        });

        it('should set default isActive to true', async () => {
            const school = new School({
                name: 'Test School'
            });
            await school.save();

            expect(school.isActive).toBe(true);
        });

        it('should set default country to USA', async () => {
            const school = new School({
                name: 'Test School',
                address: {
                    city: 'Test City'
                }
            });
            await school.save();

            expect(school.address.country).toBe('USA');
        });
    });

    describe('School Update', () => {
        it('should update school fields', async () => {
            const school = await new School({
                name: 'Original Name',
                address: { city: 'Original City' }
            }).save();

            school.name = 'Updated Name';
            school.address.city = 'Updated City';
            await school.save();

            const updated = await School.findById(school._id);
            expect(updated.name).toBe('Updated Name');
            expect(updated.address.city).toBe('Updated City');
        });

        it('should deactivate school', async () => {
            const school = await new School({
                name: 'Test School'
            }).save();

            school.isActive = false;
            await school.save();

            const updated = await School.findById(school._id);
            expect(updated.isActive).toBe(false);
        });
    });

    describe('School Deletion', () => {
        it('should delete a school', async () => {
            const school = await new School({
                name: 'Test School'
            }).save();

            await School.findByIdAndDelete(school._id);

            const deleted = await School.findById(school._id);
            expect(deleted).toBeNull();
        });
    });

    describe('School Queries', () => {
        beforeEach(async () => {
            await School.create([
                { name: 'School A', address: { city: 'City A' }, isActive: true },
                { name: 'School B', address: { city: 'City B' }, isActive: true },
                { name: 'School C', address: { city: 'City C' }, isActive: false }
            ]);
        });

        it('should find all active schools', async () => {
            const activeSchools = await School.find({ isActive: true });
            expect(activeSchools.length).toBe(2);
        });

        it('should find school by name', async () => {
            const school = await School.findOne({ name: 'School A' });
            expect(school).toBeDefined();
            expect(school.name).toBe('School A');
        });

        it('should count schools correctly', async () => {
            const count = await School.countDocuments();
            expect(count).toBe(3);
        });

        it('should paginate results', async () => {
            const page1 = await School.find().limit(2).skip(0);
            const page2 = await School.find().limit(2).skip(2);

            expect(page1.length).toBe(2);
            expect(page2.length).toBe(1);
        });
    });

    describe('School Timestamps', () => {
        it('should have createdAt and updatedAt fields', async () => {
            const school = await new School({
                name: 'Test School'
            }).save();

            expect(school.createdAt).toBeDefined();
            expect(school.updatedAt).toBeDefined();
        });

        it('should update updatedAt on modification', async () => {
            const school = await new School({
                name: 'Test School'
            }).save();

            const originalUpdatedAt = school.updatedAt;

            // Wait a bit to ensure different timestamp
            await new Promise(resolve => setTimeout(resolve, 100));

            school.name = 'Updated Name';
            await school.save();

            expect(school.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
        });
    });
});
