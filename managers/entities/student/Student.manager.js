module.exports = class Student {

    constructor({utils, cache, config, cortex, managers, validators, mongomodels }={}){
        this.config              = config;
        this.cortex              = cortex;
        this.validators          = validators;
        this.mongomodels         = mongomodels;
        this.httpExposed         = [
            'post=createStudent',
            'get=getStudent',
            'get=getAllStudents',
            'put=updateStudent',
            'delete=deleteStudent',
            'post=transferStudent'
        ];
    }

    async createStudent({__token, firstName, lastName, email, dateOfBirth, gender, classroom, guardian, address}){
        const Student = this.mongomodels.student;
        const Classroom = this.mongomodels.classroom;
        const School = this.mongomodels.school;

        // Determine school ID based on role
        let schoolId;
        if(__token.role === 'superadmin') {
            return { error: 'Superadmin cannot create students directly. Please use a school admin account.' };
        } else {
            schoolId = __token.school;
        }

        if(!schoolId) {
            return { error: 'No school assigned to this admin' };
        }

        // Validate input
        let result = await this.validators.student.createStudent({
            firstName, lastName, email, dateOfBirth, gender, classroom, guardian, address
        });
        if(result) return { errors: result };

        // Verify school exists and is active
        const school = await School.findById(schoolId);
        if(!school) {
            return { error: 'Associated school not found' };
        }
        if(!school.isActive) {
            return { error: 'Cannot enroll student in an inactive school' };
        }

        // Verify classroom if provided
        if(classroom) {
            const classroomDoc = await Classroom.findById(classroom);
            if(!classroomDoc) {
                return { error: 'Classroom not found' };
            }
            if(classroomDoc.school.toString() !== schoolId) {
                return { error: 'Classroom does not belong to your school' };
            }
            if(!classroomDoc.isActive) {
                return { error: 'Cannot assign student to an inactive classroom' };
            }

            // Check classroom capacity
            const currentStudents = await Student.countDocuments({ classroom: classroom, isActive: true });
            if(currentStudents >= classroomDoc.capacity) {
                return { error: 'Classroom has reached maximum capacity' };
            }
        }

        // Create student
        const newStudent = new Student({
            firstName,
            lastName,
            email,
            dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
            gender,
            school: schoolId,
            classroom: classroom || null,
            guardian,
            address,
            enrollmentDate: new Date()
        });

        await newStudent.save();

        return { student: newStudent };
    }

    async getStudent({__token, __query}){
        const { studentId } = __query;
        const Student = this.mongomodels.student;

        const student = await Student.findById(studentId)
            .populate('school', 'name')
            .populate('classroom', 'name grade section');

        if(!student) {
            return { error: 'Student not found' };
        }

        // School admin can only view students in their school
        if(__token.role === 'school_admin' && student.school._id.toString() !== __token.school) {
            return { error: 'Access denied. You can only view students in your school.' };
        }

        return { student };
    }

    async getAllStudents({__token, __query}){
        const Student = this.mongomodels.student;
        const { page = 1, limit = 10, schoolId, classroomId, search, isActive } = __query || {};

        const query = {};

        // School admin can only see students in their school
        if(__token.role === 'school_admin') {
            query.school = __token.school;
        } else if(schoolId) {
            query.school = schoolId;
        }

        if(classroomId) query.classroom = classroomId;
        if(typeof isActive !== 'undefined') {
            query.isActive = isActive === 'true';
        }
        if(search) {
            query.$or = [
                { firstName: { $regex: search, $options: 'i' } },
                { lastName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        const students = await Student.find(query)
            .populate('school', 'name')
            .populate('classroom', 'name grade section')
            .skip((page - 1) * limit)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await Student.countDocuments(query);

        return {
            students,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        };
    }

    async updateStudent({__token, __body}){
        const { studentId, firstName, lastName, email, dateOfBirth, gender, classroom, guardian, address, isActive } = __body;

        const Student = this.mongomodels.student;
        const Classroom = this.mongomodels.classroom;

        // Find student first
        const student = await Student.findById(studentId);
        if(!student) {
            return { error: 'Student not found' };
        }

        // School admin can only update students in their school
        if(__token.role === 'school_admin' && student.school.toString() !== __token.school) {
            return { error: 'Access denied. You can only update students in your school.' };
        }

        // Superadmin cannot directly update students
        if(__token.role === 'superadmin') {
            return { error: 'Superadmin cannot directly update students. This should be done by the school admin.' };
        }

        // Validate input
        let result = await this.validators.student.updateStudent({
            firstName, lastName, email, dateOfBirth, gender, classroom, guardian, address, isActive
        });
        if(result) return { errors: result };

        // Verify classroom if changing
        if(classroom && classroom !== student.classroom?.toString()) {
            const classroomDoc = await Classroom.findById(classroom);
            if(!classroomDoc) {
                return { error: 'Classroom not found' };
            }
            if(classroomDoc.school.toString() !== __token.school) {
                return { error: 'Classroom does not belong to your school' };
            }
            if(!classroomDoc.isActive) {
                return { error: 'Cannot assign student to an inactive classroom' };
            }

            // Check classroom capacity
            const currentStudents = await Student.countDocuments({
                classroom: classroom,
                isActive: true,
                _id: { $ne: studentId }
            });
            if(currentStudents >= classroomDoc.capacity) {
                return { error: 'Classroom has reached maximum capacity' };
            }
        }

        const updateData = {};
        if(firstName) updateData.firstName = firstName;
        if(lastName) updateData.lastName = lastName;
        if(email) updateData.email = email;
        if(dateOfBirth) updateData.dateOfBirth = new Date(dateOfBirth);
        if(gender) updateData.gender = gender;
        if(classroom) updateData.classroom = classroom;
        if(guardian) updateData.guardian = guardian;
        if(address) updateData.address = address;
        if(typeof isActive === 'boolean') updateData.isActive = isActive;

        const updatedStudent = await Student.findByIdAndUpdate(
            studentId,
            updateData,
            { new: true, runValidators: true }
        )
            .populate('school', 'name')
            .populate('classroom', 'name grade section');

        return { student: updatedStudent };
    }

    async deleteStudent({__token, __query}){
        const { studentId } = __query;

        const Student = this.mongomodels.student;

        // Find student first
        const student = await Student.findById(studentId);
        if(!student) {
            return { error: 'Student not found' };
        }

        // School admin can only delete students in their school
        if(__token.role === 'school_admin' && student.school.toString() !== __token.school) {
            return { error: 'Access denied. You can only delete students in your school.' };
        }

        // Superadmin cannot directly delete students
        if(__token.role === 'superadmin') {
            return { error: 'Superadmin cannot directly delete students. This should be done by the school admin.' };
        }

        await Student.findByIdAndDelete(studentId);

        return { message: 'Student deleted successfully' };
    }

    async transferStudent({__token, studentId, toSchool, toClassroom, reason}){
        const Student = this.mongomodels.student;
        const School = this.mongomodels.school;
        const Classroom = this.mongomodels.classroom;

        // Validate input
        let result = await this.validators.student.transferStudent({
            studentId, toSchool, toClassroom, reason
        });
        if(result) return { errors: result };

        // Find student
        const student = await Student.findById(studentId);
        if(!student) {
            return { error: 'Student not found' };
        }

        // Only superadmin or the student's current school admin can initiate transfer
        if(__token.role === 'school_admin' && student.school.toString() !== __token.school) {
            return { error: 'Access denied. You can only transfer students from your school.' };
        }

        // Verify target school exists and is active
        const targetSchool = await School.findById(toSchool);
        if(!targetSchool) {
            return { error: 'Target school not found' };
        }
        if(!targetSchool.isActive) {
            return { error: 'Cannot transfer student to an inactive school' };
        }

        // Verify target classroom if provided
        let targetClassroom = null;
        if(toClassroom) {
            targetClassroom = await Classroom.findById(toClassroom);
            if(!targetClassroom) {
                return { error: 'Target classroom not found' };
            }
            if(targetClassroom.school.toString() !== toSchool) {
                return { error: 'Target classroom does not belong to the target school' };
            }
            if(!targetClassroom.isActive) {
                return { error: 'Cannot transfer student to an inactive classroom' };
            }

            // Check classroom capacity
            const currentStudents = await Student.countDocuments({
                classroom: toClassroom,
                isActive: true
            });
            if(currentStudents >= targetClassroom.capacity) {
                return { error: 'Target classroom has reached maximum capacity' };
            }
        }

        // Record transfer history
        const transferRecord = {
            fromSchool: student.school,
            toSchool: toSchool,
            fromClassroom: student.classroom || null,
            toClassroom: toClassroom || null,
            transferDate: new Date(),
            reason: reason || 'No reason provided'
        };

        // Update student
        student.school = toSchool;
        student.classroom = toClassroom || null;
        student.transferHistory.push(transferRecord);

        await student.save();

        const updatedStudent = await Student.findById(studentId)
            .populate('school', 'name')
            .populate('classroom', 'name grade section')
            .populate('transferHistory.fromSchool', 'name')
            .populate('transferHistory.toSchool', 'name');

        return {
            message: 'Student transferred successfully',
            student: updatedStudent
        };
    }
}
