const mongoose = require('mongoose');
const Student = require('../managers/entities/student/Student.mongoModel');
const School = require('../managers/entities/school/School.mongoModel');
const Classroom = require('../managers/entities/classroom/Classroom.mongoModel');

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/school_management_test';

describe('Student Manager Tests', () => {
    let testSchool;
    let testClassroom;

    beforeAll(async () => {
        await mongoose.connect(TEST_MONGO_URI);
    });

    beforeEach(async () => {
        testSchool = await new School({
            name: 'Test School',
            address: { city: 'Test City' }
        }).save();

        testClassroom = await new Classroom({
            name: 'Room 101',
            school: testSchool._id,
            capacity: 30
        }).save();
    });

    afterEach(async () => {
        await Student.deleteMany({});
        await Classroom.deleteMany({});
        await School.deleteMany({});
    });

    afterAll(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
    });

    describe('Student Creation', () => {
        it('should create a student successfully', async () => {
            const studentData = {
                firstName: 'John',
                lastName: 'Doe',
                email: 'john.doe@student.edu',
                dateOfBirth: new Date('2015-05-15'),
                gender: 'male',
                school: testSchool._id,
                classroom: testClassroom._id,
                guardian: {
                    name: 'Jane Doe',
                    relationship: 'Mother',
                    phone: '555-0124',
                    email: 'jane.doe@email.com'
                },
                address: {
                    street: '456 Oak St',
                    city: 'Test City',
                    state: 'TS',
                    zipCode: '12345'
                }
            };

            const student = new Student(studentData);
            await student.save();

            expect(student._id).toBeDefined();
            expect(student.firstName).toBe('John');
            expect(student.lastName).toBe('Doe');
            expect(student.isActive).toBe(true);
            expect(student.enrollmentDate).toBeDefined();
        });

        it('should fail without required firstName', async () => {
            const student = new Student({
                lastName: 'Doe',
                school: testSchool._id
            });

            await expect(student.save()).rejects.toThrow();
        });

        it('should fail without required lastName', async () => {
            const student = new Student({
                firstName: 'John',
                school: testSchool._id
            });

            await expect(student.save()).rejects.toThrow();
        });

        it('should fail without required school', async () => {
            const student = new Student({
                firstName: 'John',
                lastName: 'Doe'
            });

            await expect(student.save()).rejects.toThrow();
        });

        it('should accept valid gender values', async () => {
            const maleStudent = await new Student({
                firstName: 'John',
                lastName: 'Doe',
                gender: 'male',
                school: testSchool._id
            }).save();
            expect(maleStudent.gender).toBe('male');

            const femaleStudent = await new Student({
                firstName: 'Jane',
                lastName: 'Doe',
                gender: 'female',
                school: testSchool._id
            }).save();
            expect(femaleStudent.gender).toBe('female');

            const otherStudent = await new Student({
                firstName: 'Alex',
                lastName: 'Doe',
                gender: 'other',
                school: testSchool._id
            }).save();
            expect(otherStudent.gender).toBe('other');
        });

        it('should reject invalid gender values', async () => {
            const student = new Student({
                firstName: 'John',
                lastName: 'Doe',
                gender: 'invalid',
                school: testSchool._id
            });

            await expect(student.save()).rejects.toThrow();
        });
    });

    describe('Student Guardian', () => {
        it('should store guardian information', async () => {
            const student = await new Student({
                firstName: 'John',
                lastName: 'Doe',
                school: testSchool._id,
                guardian: {
                    name: 'Jane Doe',
                    relationship: 'Mother',
                    phone: '555-0124',
                    email: 'jane.doe@email.com'
                }
            }).save();

            expect(student.guardian.name).toBe('Jane Doe');
            expect(student.guardian.relationship).toBe('Mother');
        });
    });

    describe('Student Transfer', () => {
        let school2;
        let classroom2;

        beforeEach(async () => {
            school2 = await new School({ name: 'School 2' }).save();
            classroom2 = await new Classroom({
                name: 'Room 201',
                school: school2._id,
                capacity: 25
            }).save();
        });

        it('should record transfer history', async () => {
            const student = await new Student({
                firstName: 'John',
                lastName: 'Doe',
                school: testSchool._id,
                classroom: testClassroom._id
            }).save();

            // Simulate transfer
            student.transferHistory.push({
                fromSchool: testSchool._id,
                toSchool: school2._id,
                fromClassroom: testClassroom._id,
                toClassroom: classroom2._id,
                transferDate: new Date(),
                reason: 'Family relocation'
            });
            student.school = school2._id;
            student.classroom = classroom2._id;
            await student.save();

            expect(student.transferHistory.length).toBe(1);
            expect(student.transferHistory[0].reason).toBe('Family relocation');
            expect(student.school.toString()).toBe(school2._id.toString());
        });

        it('should preserve multiple transfers', async () => {
            const school3 = await new School({ name: 'School 3' }).save();

            const student = await new Student({
                firstName: 'John',
                lastName: 'Doe',
                school: testSchool._id
            }).save();

            // First transfer
            student.transferHistory.push({
                fromSchool: testSchool._id,
                toSchool: school2._id,
                transferDate: new Date()
            });
            student.school = school2._id;
            await student.save();

            // Second transfer
            student.transferHistory.push({
                fromSchool: school2._id,
                toSchool: school3._id,
                transferDate: new Date()
            });
            student.school = school3._id;
            await student.save();

            expect(student.transferHistory.length).toBe(2);
        });
    });

    describe('Student Queries', () => {
        beforeEach(async () => {
            await Student.create([
                { firstName: 'John', lastName: 'Doe', school: testSchool._id, classroom: testClassroom._id, isActive: true },
                { firstName: 'Jane', lastName: 'Doe', school: testSchool._id, classroom: testClassroom._id, isActive: true },
                { firstName: 'Bob', lastName: 'Smith', school: testSchool._id, isActive: false }
            ]);
        });

        it('should find students by school', async () => {
            const students = await Student.find({ school: testSchool._id });
            expect(students.length).toBe(3);
        });

        it('should find students by classroom', async () => {
            const students = await Student.find({ classroom: testClassroom._id });
            expect(students.length).toBe(2);
        });

        it('should find active students', async () => {
            const activeStudents = await Student.find({ isActive: true });
            expect(activeStudents.length).toBe(2);
        });

        it('should search students by name', async () => {
            const doeStudents = await Student.find({ lastName: 'Doe' });
            expect(doeStudents.length).toBe(2);
        });

        it('should populate school and classroom', async () => {
            const student = await Student.findOne({ firstName: 'John' })
                .populate('school')
                .populate('classroom');

            expect(student.school.name).toBe('Test School');
            expect(student.classroom.name).toBe('Room 101');
        });
    });

    describe('Student Update', () => {
        it('should update student fields', async () => {
            const student = await new Student({
                firstName: 'John',
                lastName: 'Doe',
                school: testSchool._id
            }).save();

            student.firstName = 'Johnny';
            student.email = 'johnny.doe@student.edu';
            await student.save();

            const updated = await Student.findById(student._id);
            expect(updated.firstName).toBe('Johnny');
            expect(updated.email).toBe('johnny.doe@student.edu');
        });

        it('should deactivate student', async () => {
            const student = await new Student({
                firstName: 'John',
                lastName: 'Doe',
                school: testSchool._id
            }).save();

            student.isActive = false;
            await student.save();

            const updated = await Student.findById(student._id);
            expect(updated.isActive).toBe(false);
        });

        it('should change classroom', async () => {
            const classroom2 = await new Classroom({
                name: 'Room 102',
                school: testSchool._id,
                capacity: 25
            }).save();

            const student = await new Student({
                firstName: 'John',
                lastName: 'Doe',
                school: testSchool._id,
                classroom: testClassroom._id
            }).save();

            student.classroom = classroom2._id;
            await student.save();

            const updated = await Student.findById(student._id);
            expect(updated.classroom.toString()).toBe(classroom2._id.toString());
        });
    });

    describe('Student Timestamps', () => {
        it('should have createdAt and updatedAt', async () => {
            const student = await new Student({
                firstName: 'John',
                lastName: 'Doe',
                school: testSchool._id
            }).save();

            expect(student.createdAt).toBeDefined();
            expect(student.updatedAt).toBeDefined();
        });

        it('should set enrollmentDate by default', async () => {
            const student = await new Student({
                firstName: 'John',
                lastName: 'Doe',
                school: testSchool._id
            }).save();

            expect(student.enrollmentDate).toBeDefined();
        });
    });
});
