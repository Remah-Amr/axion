const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 100
    },
    lastName: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 100
    },
    email: {
        type: String,
        trim: true,
        lowercase: true
    },
    dateOfBirth: {
        type: Date
    },
    gender: {
        type: String,
        enum: ['male', 'female', 'other']
    },
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'School',
        required: true
    },
    classroom: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Classroom'
    },
    enrollmentDate: {
        type: Date,
        default: Date.now
    },
    guardian: {
        name: { type: String, trim: true },
        relationship: { type: String, trim: true },
        phone: { type: String, trim: true },
        email: { type: String, trim: true, lowercase: true }
    },
    address: {
        street: { type: String, trim: true },
        city: { type: String, trim: true },
        state: { type: String, trim: true },
        zipCode: { type: String, trim: true },
        country: { type: String, trim: true }
    },
    transferHistory: [{
        fromSchool: { type: mongoose.Schema.Types.ObjectId, ref: 'School' },
        toSchool: { type: mongoose.Schema.Types.ObjectId, ref: 'School' },
        fromClassroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom' },
        toClassroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom' },
        transferDate: { type: Date, default: Date.now },
        reason: { type: String }
    }],
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

studentSchema.index({ school: 1 });
studentSchema.index({ classroom: 1 });
studentSchema.index({ firstName: 'text', lastName: 'text' });

studentSchema.virtual('fullName').get(function() {
    return `${this.firstName} ${this.lastName}`;
});

module.exports = mongoose.model('Student', studentSchema);
