module.exports = {
    createSchool: [
        {
            path: 'name',
            type: 'string',
            length: { min: 2, max: 200 },
            required: true,
        },
        {
            path: 'address',
            type: 'object',
        },
        {
            path: 'phone',
            type: 'string',
            length: { min: 5, max: 20 },
        },
        {
            path: 'email',
            type: 'string',
        },
        {
            path: 'website',
            type: 'string',
        },
        {
            path: 'establishedYear',
            type: 'number',
        },
        {
            path: 'description',
            type: 'string',
            length: { max: 2000 },
        }
    ],
    updateSchool: [
        {
            path: 'name',
            type: 'string',
            length: { min: 2, max: 200 },
        },
        {
            path: 'address',
            type: 'object',
        },
        {
            path: 'phone',
            type: 'string',
            length: { min: 5, max: 20 },
        },
        {
            path: 'email',
            type: 'string',
        },
        {
            path: 'website',
            type: 'string',
        },
        {
            path: 'establishedYear',
            type: 'number',
        },
        {
            path: 'description',
            type: 'string',
            length: { max: 2000 },
        },
        {
            path: 'isActive',
            type: 'boolean',
        }
    ]
};
