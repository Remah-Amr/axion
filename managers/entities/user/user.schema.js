module.exports = {
    register: [
        {
            label: 'Username',
            model: 'username',
            required: true,
        },
        {
            label: 'Email',
            model: 'email',
            required: true,
        },
        {
            label: 'Password',
            model: 'password',
            required: true,
        },
        {
            label: 'Role',
            path: 'role',
            type: 'string',
            oneOf: ['superadmin', 'school_admin'],
        },
        {
            label: 'School',
            path: 'school',
            type: 'string',
        }
    ],
    login: [
        {
            label: 'Email',
            model: 'email',
            required: true,
        },
        {
            label: 'Password',
            model: 'password',
            required: true,
        }
    ],
    updateUser: [
        {
            model: 'username',
        },
        {
            model: 'email',
        },
        {
            path: 'isActive',
            type: 'boolean',
        }
    ]
};
