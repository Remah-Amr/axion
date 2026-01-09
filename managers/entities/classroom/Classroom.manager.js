module.exports = class Classroom {

    constructor({utils, cache, config, cortex, managers, validators, mongomodels }={}){
        this.config              = config;
        this.cortex              = cortex;
        this.validators          = validators;
        this.mongomodels         = mongomodels;
        this.httpExposed         = [
            'post=createClassroom',
            'get=getClassroom',
            'get=getAllClassrooms',
            'put=updateClassroom',
            'delete=deleteClassroom'
        ];
    }

    async createClassroom({__token, name, capacity, grade, section, resources}){
        const Classroom = this.mongomodels.classroom;
        const School = this.mongomodels.school;

        // Determine school ID based on role
        let schoolId;
        if(__token.role === 'superadmin') {
            return { error: 'Superadmin cannot create classrooms. Please assign a school admin.' };
        } else {
            schoolId = __token.school;
        }

        if(!schoolId) {
            return { error: 'No school assigned to this admin' };
        }

        // Validate input
        let result = await this.validators.classroom.createClassroom({
            name, capacity, grade, section, resources
        });
        if(result) return { errors: result };

        // Verify school exists and is active
        const school = await School.findById(schoolId);
        if(!school) {
            return { error: 'Associated school not found' };
        }
        if(!school.isActive) {
            return { error: 'Cannot create classroom in an inactive school' };
        }

        // Check for duplicate classroom name in the same school
        const existingClassroom = await Classroom.findOne({ name, school: schoolId });
        if(existingClassroom) {
            return { error: 'A classroom with this name already exists in your school' };
        }

        // Create classroom
        const newClassroom = new Classroom({
            name,
            school: schoolId,
            capacity,
            grade,
            section,
            resources: resources || []
        });

        await newClassroom.save();

        return { classroom: newClassroom };
    }

    async getClassroom({__token, __query}){
        const { classroomId } = __query;
        const Classroom = this.mongomodels.classroom;

        const classroom = await Classroom.findById(classroomId).populate('school');
        if(!classroom) {
            return { error: 'Classroom not found' };
        }

        // School admin can only view classrooms in their school
        if(__token.role === 'school_admin' && classroom.school._id.toString() !== __token.school) {
            return { error: 'Access denied. You can only view classrooms in your school.' };
        }

        return { classroom };
    }

    async getAllClassrooms({__token, __query}){
        const Classroom = this.mongomodels.classroom;
        const { page = 1, limit = 10, schoolId, grade, isActive } = __query || {};

        const query = {};

        // School admin can only see classrooms in their school
        if(__token.role === 'school_admin') {
            query.school = __token.school;
        } else if(schoolId) {
            query.school = schoolId;
        }

        if(grade) query.grade = grade;
        if(typeof isActive !== 'undefined') {
            query.isActive = isActive === 'true';
        }

        const classrooms = await Classroom.find(query)
            .populate('school', 'name')
            .skip((page - 1) * limit)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await Classroom.countDocuments(query);

        return {
            classrooms,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        };
    }

    async updateClassroom({__token, __body}){
        const { classroomId, name, capacity, grade, section, resources, isActive } = __body;

        const Classroom = this.mongomodels.classroom;

        // Find classroom first
        const classroom = await Classroom.findById(classroomId);
        if(!classroom) {
            return { error: 'Classroom not found' };
        }

        // School admin can only update classrooms in their school
        if(__token.role === 'school_admin' && classroom.school.toString() !== __token.school) {
            return { error: 'Access denied. You can only update classrooms in your school.' };
        }

        // Superadmin cannot directly update classrooms
        if(__token.role === 'superadmin') {
            return { error: 'Superadmin cannot directly update classrooms. This should be done by the school admin.' };
        }

        // Validate input
        let result = await this.validators.classroom.updateClassroom({
            name, capacity, grade, section, resources, isActive
        });
        if(result) return { errors: result };

        // Check for duplicate name in the same school (excluding current classroom)
        if(name) {
            const existingClassroom = await Classroom.findOne({
                name,
                school: classroom.school,
                _id: { $ne: classroomId }
            });
            if(existingClassroom) {
                return { error: 'Another classroom with this name already exists in your school' };
            }
        }

        const updateData = {};
        if(name) updateData.name = name;
        if(capacity) updateData.capacity = capacity;
        if(grade) updateData.grade = grade;
        if(section) updateData.section = section;
        if(resources) updateData.resources = resources;
        if(typeof isActive === 'boolean') updateData.isActive = isActive;

        const updatedClassroom = await Classroom.findByIdAndUpdate(
            classroomId,
            updateData,
            { new: true, runValidators: true }
        ).populate('school', 'name');

        return { classroom: updatedClassroom };
    }

    async deleteClassroom({__token, __query}){
        const { classroomId } = __query;

        const Classroom = this.mongomodels.classroom;
        const Student = this.mongomodels.student;

        // Find classroom first
        const classroom = await Classroom.findById(classroomId);
        if(!classroom) {
            return { error: 'Classroom not found' };
        }

        // School admin can only delete classrooms in their school
        if(__token.role === 'school_admin' && classroom.school.toString() !== __token.school) {
            return { error: 'Access denied. You can only delete classrooms in your school.' };
        }

        // Superadmin cannot directly delete classrooms
        if(__token.role === 'superadmin') {
            return { error: 'Superadmin cannot directly delete classrooms. This should be done by the school admin.' };
        }

        // Check if classroom has students
        const studentsCount = await Student.countDocuments({ classroom: classroomId });
        if(studentsCount > 0) {
            return { error: `Cannot delete classroom. ${studentsCount} student(s) are assigned to this classroom.` };
        }

        await Classroom.findByIdAndDelete(classroomId);

        return { message: 'Classroom deleted successfully' };
    }
}
