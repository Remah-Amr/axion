module.exports = class User {

    constructor({utils, cache, config, cortex, managers, validators, mongomodels }={}){
        this.config              = config;
        this.cortex              = cortex;
        this.validators          = validators;
        this.mongomodels         = mongomodels;
        this.tokenManager        = managers.token;
        this.usersCollection     = "users";
        this.httpExposed         = [
            'post=register',
            'post=login',
            'get=getProfile',
            'get=getAllUsers',
            'put=updateUser',
            'delete=deleteUser'
        ];
    }

    async register({username, email, password, role, school}){
        const User = this.mongomodels.user;

        // Validate input
        let result = await this.validators.user.register({username, email, password, role, school});
        if(result) return { errors: result };

        // Check if user already exists
        const existingUser = await User.findOne({
            $or: [{ email }, { username }]
        });
        if(existingUser) {
            return { error: 'User with this email or username already exists' };
        }

        // Validate school_admin must have a school assigned
        if(role === 'school_admin' && !school) {
            return { error: 'School admin must be assigned to a school' };
        }

        // Validate school exists if provided
        if(school) {
            const School = this.mongomodels.school;
            const schoolExists = await School.findById(school);
            if(!schoolExists) {
                return { error: 'Assigned school does not exist' };
            }
        }

        // Create user
        const newUser = new User({
            username,
            email,
            password,
            role: role || 'school_admin',
            school: school || null
        });

        await newUser.save();

        // Generate token
        let longToken = this.tokenManager.genLongToken({
            userId: newUser._id.toString(),
            userKey: newUser.email,
            role: newUser.role,
            school: newUser.school ? newUser.school.toString() : null
        });

        return {
            user: newUser.toSafeObject(),
            longToken
        };
    }

    async login({email, password}){
        const User = this.mongomodels.user;

        // Validate input
        let result = await this.validators.user.login({email, password});
        if(result) return { errors: result };

        // Find user
        const user = await User.findOne({ email });
        if(!user) {
            return { error: 'Invalid email or password' };
        }

        // Check if user is active
        if(!user.isActive) {
            return { error: 'Account is deactivated. Please contact administrator.' };
        }

        // Verify password
        const isValidPassword = await user.comparePassword(password);
        if(!isValidPassword) {
            return { error: 'Invalid email or password' };
        }

        // Generate token
        let longToken = this.tokenManager.genLongToken({
            userId: user._id.toString(),
            userKey: user.email,
            role: user.role,
            school: user.school ? user.school.toString() : null
        });

        return {
            user: user.toSafeObject(),
            longToken
        };
    }

    async getProfile({__token}){
        const User = this.mongomodels.user;

        const user = await User.findById(__token.userId).populate('school');
        if(!user) {
            return { error: 'User not found' };
        }

        return { user: user.toSafeObject() };
    }

    async getAllUsers({__token, __query}){
        // Only superadmin can get all users
        if(__token.role !== 'superadmin') {
            return { error: 'Access denied. Superadmin only.' };
        }

        const User = this.mongomodels.user;
        const { page = 1, limit = 10, role, school } = __query || {};

        const query = {};
        if(role) query.role = role;
        if(school) query.school = school;

        const users = await User.find(query)
            .populate('school')
            .select('-password')
            .skip((page - 1) * limit)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await User.countDocuments(query);

        return {
            users,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        };
    }

    async updateUser({__token, __body}){
        const { userId, username, email, isActive, role, school } = __body;

        // Only superadmin can update other users
        if(__token.role !== 'superadmin' && __token.userId !== userId) {
            return { error: 'Access denied' };
        }

        // Non-superadmin cannot change roles
        if(__token.role !== 'superadmin' && (role || school)) {
            return { error: 'Only superadmin can change user roles or school assignment' };
        }

        const User = this.mongomodels.user;

        const updateData = {};
        if(username) updateData.username = username;
        if(email) updateData.email = email;
        if(typeof isActive === 'boolean') updateData.isActive = isActive;
        if(role) updateData.role = role;
        if(school) updateData.school = school;

        const user = await User.findByIdAndUpdate(
            userId || __token.userId,
            updateData,
            { new: true, runValidators: true }
        ).select('-password');

        if(!user) {
            return { error: 'User not found' };
        }

        return { user };
    }

    async deleteUser({__token, __query}){
        const { userId } = __query;

        // Only superadmin can delete users
        if(__token.role !== 'superadmin') {
            return { error: 'Access denied. Superadmin only.' };
        }

        // Cannot delete self
        if(__token.userId === userId) {
            return { error: 'Cannot delete your own account' };
        }

        const User = this.mongomodels.user;

        const user = await User.findByIdAndDelete(userId);
        if(!user) {
            return { error: 'User not found' };
        }

        return { message: 'User deleted successfully' };
    }
}
