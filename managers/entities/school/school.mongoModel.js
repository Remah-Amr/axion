const mongoose = require('mongoose');

const schoolSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 200
    },
    address: {
        street: { type: String, trim: true },
        city: { type: String, trim: true },
        state: { type: String, trim: true },
        zipCode: { type: String, trim: true },
        country: { type: String, trim: true, default: 'USA' }
    },
    phone: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true
    },
    website: {
        type: String,
        trim: true
    },
    establishedYear: {
        type: Number
    },
    description: {
        type: String,
        maxlength: 2000
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

schoolSchema.index({ name: 'text', 'address.city': 'text' });

module.exports = mongoose.model('School', schoolSchema);
