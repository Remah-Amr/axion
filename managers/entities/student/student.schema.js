module.exports = {
    createStudent: [
        {
            path: 'firstName',
            type: 'string',
            length: { min: 1, max: 100 },
            required: true,
        },
        {
            path: 'lastName',
            type: 'string',
            length: { min: 1, max: 100 },
            required: true,
        },
        {
            path: 'email',
            type: 'string',
        },
        {
            path: 'dateOfBirth',
            type: 'string',
        },
        {
            path: 'gender',
            type: 'string',
            oneOf: ['male', 'female', 'other'],
        },
        {
            path: 'classroom',
            type: 'string',
        },
        {
            path: 'guardian',
            type: 'object',
        },
        {
            path: 'address',
            type: 'object',
        }
    ],
    updateStudent: [
        {
            path: 'firstName',
            type: 'string',
            length: { min: 1, max: 100 },
        },
        {
            path: 'lastName',
            type: 'string',
            length: { min: 1, max: 100 },
        },
        {
            path: 'email',
            type: 'string',
        },
        {
            path: 'dateOfBirth',
            type: 'string',
        },
        {
            path: 'gender',
            type: 'string',
            oneOf: ['male', 'female', 'other'],
        },
        {
            path: 'classroom',
            type: 'string',
        },
        {
            path: 'guardian',
            type: 'object',
        },
        {
            path: 'address',
            type: 'object',
        },
        {
            path: 'isActive',
            type: 'boolean',
        }
    ],
    transferStudent: [
        {
            path: 'studentId',
            type: 'string',
            required: true,
        },
        {
            path: 'toSchool',
            type: 'string',
            required: true,
        },
        {
            path: 'toClassroom',
            type: 'string',
        },
        {
            path: 'reason',
            type: 'string',
            length: { max: 500 },
        }
    ]
};
