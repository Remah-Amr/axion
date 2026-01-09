const mongoose = require('mongoose');

const classroomSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 100
    },
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'School',
        required: true
    },
    capacity: {
        type: Number,
        required: true,
        min: 1,
        max: 500
    },
    grade: {
        type: String,
        trim: true
    },
    section: {
        type: String,
        trim: true
    },
    resources: [{
        name: { type: String, trim: true },
        quantity: { type: Number, default: 1 },
        description: { type: String }
    }],
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

classroomSchema.index({ school: 1, name: 1 }, { unique: true });
classroomSchema.index({ school: 1 });

module.exports = mongoose.model('Classroom', classroomSchema);
