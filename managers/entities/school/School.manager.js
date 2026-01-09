module.exports = class School {

    constructor({utils, cache, config, cortex, managers, validators, mongomodels }={}){
        this.config              = config;
        this.cortex              = cortex;
        this.validators          = validators;
        this.mongomodels         = mongomodels;
        this.httpExposed         = [
            'post=createSchool',
            'get=getSchool',
            'get=getAllSchools',
            'put=updateSchool',
            'delete=deleteSchool'
        ];
    }

    async createSchool({__token, name, address, phone, email, website, establishedYear, description}){
        // Only superadmin can create schools
        if(__token.role !== 'superadmin') {
            return { error: 'Access denied. Only superadmin can create schools.' };
        }

        const School = this.mongomodels.school;

        // Validate input
        let result = await this.validators.school.createSchool({
            name, address, phone, email, website, establishedYear, description
        });
        if(result) return { errors: result };

        // Check if school with same name exists
        const existingSchool = await School.findOne({ name });
        if(existingSchool) {
            return { error: 'School with this name already exists' };
        }

        // Create school
        const newSchool = new School({
            name,
            address,
            phone,
            email,
            website,
            establishedYear,
            description
        });

        await newSchool.save();

        return { school: newSchool };
    }

    async getSchool({__token, __query}){
        const { schoolId } = __query;
        const School = this.mongomodels.school;

        // School admin can only view their own school
        if(__token.role === 'school_admin' && __token.school !== schoolId) {
            return { error: 'Access denied. You can only view your own school.' };
        }

        const school = await School.findById(schoolId);
        if(!school) {
            return { error: 'School not found' };
        }

        return { school };
    }

    async getAllSchools({__token, __query}){
        const School = this.mongomodels.school;
        const { page = 1, limit = 10, search, isActive } = __query || {};

        // School admin can only see their own school
        if(__token.role === 'school_admin') {
            const school = await School.findById(__token.school);
            return {
                schools: school ? [school] : [],
                pagination: {
                    page: 1,
                    limit: 1,
                    total: school ? 1 : 0,
                    pages: 1
                }
            };
        }

        // Superadmin can see all schools
        const query = {};
        if(search) {
            query.$text = { $search: search };
        }
        if(typeof isActive !== 'undefined') {
            query.isActive = isActive === 'true';
        }

        const schools = await School.find(query)
            .skip((page - 1) * limit)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await School.countDocuments(query);

        return {
            schools,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        };
    }

    async updateSchool({__token, __body}){
        const { schoolId, name, address, phone, email, website, establishedYear, description, isActive } = __body;

        // Only superadmin can update schools
        if(__token.role !== 'superadmin') {
            return { error: 'Access denied. Only superadmin can update schools.' };
        }

        const School = this.mongomodels.school;

        // Validate input
        let result = await this.validators.school.updateSchool({
            name, address, phone, email, website, establishedYear, description, isActive
        });
        if(result) return { errors: result };

        // Check if school with same name exists (excluding current school)
        if(name) {
            const existingSchool = await School.findOne({ name, _id: { $ne: schoolId } });
            if(existingSchool) {
                return { error: 'Another school with this name already exists' };
            }
        }

        const updateData = {};
        if(name) updateData.name = name;
        if(address) updateData.address = address;
        if(phone) updateData.phone = phone;
        if(email) updateData.email = email;
        if(website) updateData.website = website;
        if(establishedYear) updateData.establishedYear = establishedYear;
        if(description) updateData.description = description;
        if(typeof isActive === 'boolean') updateData.isActive = isActive;

        const school = await School.findByIdAndUpdate(
            schoolId,
            updateData,
            { new: true, runValidators: true }
        );

        if(!school) {
            return { error: 'School not found' };
        }

        return { school };
    }

    async deleteSchool({__token, __query}){
        const { schoolId } = __query;

        // Only superadmin can delete schools
        if(__token.role !== 'superadmin') {
            return { error: 'Access denied. Only superadmin can delete schools.' };
        }

        const School = this.mongomodels.school;
        const User = this.mongomodels.user;
        const Classroom = this.mongomodels.classroom;
        const Student = this.mongomodels.student;

        // Check if school has associated users
        const usersCount = await User.countDocuments({ school: schoolId });
        if(usersCount > 0) {
            return { error: `Cannot delete school. ${usersCount} user(s) are assigned to this school.` };
        }

        // Check if school has associated classrooms
        const classroomsCount = await Classroom.countDocuments({ school: schoolId });
        if(classroomsCount > 0) {
            return { error: `Cannot delete school. ${classroomsCount} classroom(s) exist in this school.` };
        }

        // Check if school has associated students
        const studentsCount = await Student.countDocuments({ school: schoolId });
        if(studentsCount > 0) {
            return { error: `Cannot delete school. ${studentsCount} student(s) are enrolled in this school.` };
        }

        const school = await School.findByIdAndDelete(schoolId);
        if(!school) {
            return { error: 'School not found' };
        }

        return { message: 'School deleted successfully' };
    }
}
