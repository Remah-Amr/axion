module.exports = {
    createClassroom: [
        {
            path: 'name',
            type: 'string',
            length: { min: 1, max: 100 },
            required: true,
        },
        {
            path: 'capacity',
            type: 'number',
            required: true,
        },
        {
            path: 'grade',
            type: 'string',
            length: { max: 20 },
        },
        {
            path: 'section',
            type: 'string',
            length: { max: 20 },
        },
        {
            path: 'resources',
            type: 'array',
        }
    ],
    updateClassroom: [
        {
            path: 'name',
            type: 'string',
            length: { min: 1, max: 100 },
        },
        {
            path: 'capacity',
            type: 'number',
        },
        {
            path: 'grade',
            type: 'string',
            length: { max: 20 },
        },
        {
            path: 'section',
            type: 'string',
            length: { max: 20 },
        },
        {
            path: 'resources',
            type: 'array',
        },
        {
            path: 'isActive',
            type: 'boolean',
        }
    ]
};
