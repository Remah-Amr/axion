const mongoose = require('mongoose');
const Classroom = require('../managers/entities/classroom/Classroom.mongoModel');
const School = require('../managers/entities/school/School.mongoModel');

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/school_management_test';

describe('Classroom Manager Tests', () => {
    let testSchool;

    beforeAll(async () => {
        await mongoose.connect(TEST_MONGO_URI);
    });

    beforeEach(async () => {
        testSchool = await new School({
            name: 'Test School',
            address: { city: 'Test City' }
        }).save();
    });

    afterEach(async () => {
        await Classroom.deleteMany({});
        await School.deleteMany({});
    });

    afterAll(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
    });

    describe('Classroom Creation', () => {
        it('should create a classroom successfully', async () => {
            const classroomData = {
                name: 'Room 101',
                school: testSchool._id,
                capacity: 30,
                grade: '5th',
                section: 'A',
                resources: [
                    { name: 'Projector', quantity: 1 },
                    { name: 'Whiteboard', quantity: 2 }
                ]
            };

            const classroom = new Classroom(classroomData);
            await classroom.save();

            expect(classroom._id).toBeDefined();
            expect(classroom.name).toBe(classroomData.name);
            expect(classroom.capacity).toBe(30);
            expect(classroom.resources.length).toBe(2);
            expect(classroom.isActive).toBe(true);
        });

        it('should fail without required name', async () => {
            const classroom = new Classroom({
                school: testSchool._id,
                capacity: 30
            });

            await expect(classroom.save()).rejects.toThrow();
        });

        it('should fail without required school', async () => {
            const classroom = new Classroom({
                name: 'Room 101',
                capacity: 30
            });

            await expect(classroom.save()).rejects.toThrow();
        });

        it('should fail without required capacity', async () => {
            const classroom = new Classroom({
                name: 'Room 101',
                school: testSchool._id
            });

            await expect(classroom.save()).rejects.toThrow();
        });

        it('should enforce unique name per school', async () => {
            await new Classroom({
                name: 'Room 101',
                school: testSchool._id,
                capacity: 30
            }).save();

            const duplicate = new Classroom({
                name: 'Room 101',
                school: testSchool._id,
                capacity: 25
            });

            await expect(duplicate.save()).rejects.toThrow();
        });

        it('should allow same name in different schools', async () => {
            const school2 = await new School({
                name: 'Another School'
            }).save();

            await new Classroom({
                name: 'Room 101',
                school: testSchool._id,
                capacity: 30
            }).save();

            const classroom2 = await new Classroom({
                name: 'Room 101',
                school: school2._id,
                capacity: 25
            }).save();

            expect(classroom2._id).toBeDefined();
        });
    });

    describe('Classroom Capacity', () => {
        it('should enforce minimum capacity of 1', async () => {
            const classroom = new Classroom({
                name: 'Room 101',
                school: testSchool._id,
                capacity: 0
            });

            await expect(classroom.save()).rejects.toThrow();
        });

        it('should enforce maximum capacity of 500', async () => {
            const classroom = new Classroom({
                name: 'Room 101',
                school: testSchool._id,
                capacity: 501
            });

            await expect(classroom.save()).rejects.toThrow();
        });

        it('should accept valid capacity', async () => {
            const classroom = await new Classroom({
                name: 'Room 101',
                school: testSchool._id,
                capacity: 250
            }).save();

            expect(classroom.capacity).toBe(250);
        });
    });

    describe('Classroom Resources', () => {
        it('should store resources array', async () => {
            const classroom = await new Classroom({
                name: 'Room 101',
                school: testSchool._id,
                capacity: 30,
                resources: [
                    { name: 'Computer', quantity: 10, description: 'Student computers' },
                    { name: 'Desk', quantity: 30, description: 'Student desks' }
                ]
            }).save();

            expect(classroom.resources.length).toBe(2);
            expect(classroom.resources[0].name).toBe('Computer');
            expect(classroom.resources[0].quantity).toBe(10);
        });

        it('should default resource quantity to 1', async () => {
            const classroom = await new Classroom({
                name: 'Room 101',
                school: testSchool._id,
                capacity: 30,
                resources: [{ name: 'Projector' }]
            }).save();

            expect(classroom.resources[0].quantity).toBe(1);
        });
    });

    describe('Classroom Queries with School', () => {
        beforeEach(async () => {
            const school2 = await new School({ name: 'School 2' }).save();

            await Classroom.create([
                { name: 'Room A', school: testSchool._id, capacity: 25, grade: '5th' },
                { name: 'Room B', school: testSchool._id, capacity: 30, grade: '6th' },
                { name: 'Room C', school: school2._id, capacity: 20, grade: '5th' }
            ]);
        });

        it('should find classrooms by school', async () => {
            const classrooms = await Classroom.find({ school: testSchool._id });
            expect(classrooms.length).toBe(2);
        });

        it('should find classrooms by grade', async () => {
            const classrooms = await Classroom.find({ grade: '5th' });
            expect(classrooms.length).toBe(2);
        });

        it('should populate school reference', async () => {
            const classroom = await Classroom.findOne({ name: 'Room A' }).populate('school');
            expect(classroom.school.name).toBe('Test School');
        });
    });

    describe('Classroom Update', () => {
        it('should update classroom fields', async () => {
            const classroom = await new Classroom({
                name: 'Original Room',
                school: testSchool._id,
                capacity: 25
            }).save();

            classroom.name = 'Updated Room';
            classroom.capacity = 35;
            await classroom.save();

            const updated = await Classroom.findById(classroom._id);
            expect(updated.name).toBe('Updated Room');
            expect(updated.capacity).toBe(35);
        });

        it('should deactivate classroom', async () => {
            const classroom = await new Classroom({
                name: 'Room 101',
                school: testSchool._id,
                capacity: 30
            }).save();

            classroom.isActive = false;
            await classroom.save();

            const updated = await Classroom.findById(classroom._id);
            expect(updated.isActive).toBe(false);
        });
    });
});
