# School Management System API

A RESTful API for managing schools, classrooms, and students with role-based access control (RBAC).

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Database Schema](#database-schema)
- [Testing](#testing)
- [Deployment](#deployment)

## Features

- **Role-Based Access Control (RBAC)**
  - Superadmin: Full system access, manages schools and users
  - School Admin: School-specific access, manages classrooms and students

- **School Management** (Superadmin only)
  - Create, read, update, delete schools
  - School profile management

- **Classroom Management** (School Admin)
  - CRUD operations for classrooms
  - Capacity and resource management
  - School-scoped access

- **Student Management** (School Admin)
  - Student enrollment and profile management
  - Transfer students between schools/classrooms
  - Transfer history tracking

- **Security**
  - JWT-based authentication
  - Rate limiting (100 req/15min general, 10 req/15min for auth)
  - Helmet security headers
  - Input validation
  - Password hashing with bcrypt

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Security**: Helmet, express-rate-limit, bcrypt
- **Validation**: qantra-pineapple (custom validator)

## Prerequisites

- Node.js >= 14.x
- MongoDB >= 4.4
- Redis (optional, for caching)

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd axion
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Update `.env` with your configuration (see Environment Variables section)

## Environment Variables

Create a `.env` file in the root directory:

```env
# Server Configuration
SERVICE_NAME=school-management-api
ENV=development
USER_PORT=5111

# MongoDB Configuration
MONGO_URI=mongodb://localhost:27017/school_management

# Redis Configuration (for caching)
REDIS_URI=redis://127.0.0.1:6379
CORTEX_REDIS=redis://127.0.0.1:6379
CORTEX_PREFIX=school
CACHE_REDIS=redis://127.0.0.1:6379
CACHE_PREFIX=school:cache

# JWT Secrets (CHANGE THESE IN PRODUCTION!)
LONG_TOKEN_SECRET=your-super-secret-long-token-key-change-me
SHORT_TOKEN_SECRET=your-super-secret-short-token-key-change-me
NACL_SECRET=your-nacl-secret-key-change-me
```

**Important**: Generate secure random strings for all secret keys in production.

## Running the Application

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

The API will be available at `http://localhost:5111`

### Health Check
```bash
curl http://localhost:5111/health
```

## API Documentation

### Base URL
```
http://localhost:5111/api
```

### Authentication
All protected endpoints require a JWT token in the `token` header:
```
token: <your-jwt-token>
```

### Endpoints

#### User Management

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/user/register` | Register a new user | Public (first superadmin) |
| POST | `/api/user/login` | Login and get token | Public |
| GET | `/api/user/getProfile` | Get current user profile | Authenticated |
| GET | `/api/user/getAllUsers` | List all users | Superadmin |
| PUT | `/api/user/updateUser` | Update user | Authenticated |
| DELETE | `/api/user/deleteUser` | Delete user | Superadmin |

#### School Management

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/school/createSchool` | Create a new school | Superadmin |
| GET | `/api/school/getSchool?schoolId=<id>` | Get school by ID | Authenticated |
| GET | `/api/school/getAllSchools` | List all schools | Authenticated |
| PUT | `/api/school/updateSchool` | Update school | Superadmin |
| DELETE | `/api/school/deleteSchool?schoolId=<id>` | Delete school | Superadmin |

#### Classroom Management

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/classroom/createClassroom` | Create classroom | School Admin |
| GET | `/api/classroom/getClassroom?classroomId=<id>` | Get classroom | Authenticated |
| GET | `/api/classroom/getAllClassrooms` | List classrooms | Authenticated |
| PUT | `/api/classroom/updateClassroom` | Update classroom | School Admin |
| DELETE | `/api/classroom/deleteClassroom?classroomId=<id>` | Delete classroom | School Admin |

#### Student Management

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/student/createStudent` | Enroll student | School Admin |
| GET | `/api/student/getStudent?studentId=<id>` | Get student | Authenticated |
| GET | `/api/student/getAllStudents` | List students | Authenticated |
| PUT | `/api/student/updateStudent` | Update student | School Admin |
| DELETE | `/api/student/deleteStudent?studentId=<id>` | Delete student | School Admin |
| POST | `/api/student/transferStudent` | Transfer student | School Admin/Superadmin |

### Request/Response Examples

#### Register User
```bash
POST /api/user/register
Content-Type: application/json

{
  "username": "admin",
  "email": "admin@example.com",
  "password": "securePassword123",
  "role": "superadmin"
}
```

Response:
```json
{
  "ok": true,
  "data": {
    "user": {
      "_id": "...",
      "username": "admin",
      "email": "admin@example.com",
      "role": "superadmin",
      "isActive": true
    },
    "longToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

#### Login
```bash
POST /api/user/login
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "securePassword123"
}
```

#### Create School (Superadmin)
```bash
POST /api/school/createSchool
Content-Type: application/json
token: <superadmin-token>

{
  "name": "Springfield Elementary",
  "address": {
    "street": "123 Main St",
    "city": "Springfield",
    "state": "IL",
    "zipCode": "62701"
  },
  "phone": "555-0123",
  "email": "info@springfield.edu"
}
```

#### Create Classroom (School Admin)
```bash
POST /api/classroom/createClassroom
Content-Type: application/json
token: <school-admin-token>

{
  "name": "Room 101",
  "capacity": 30,
  "grade": "5th",
  "section": "A",
  "resources": [
    {"name": "Projector", "quantity": 1},
    {"name": "Whiteboard", "quantity": 2}
  ]
}
```

#### Enroll Student (School Admin)
```bash
POST /api/student/createStudent
Content-Type: application/json
token: <school-admin-token>

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@student.edu",
  "dateOfBirth": "2015-05-15",
  "gender": "male",
  "classroom": "<classroom-id>",
  "guardian": {
    "name": "Jane Doe",
    "relationship": "Mother",
    "phone": "555-0124",
    "email": "jane.doe@email.com"
  }
}
```

#### Transfer Student
```bash
POST /api/student/transferStudent
Content-Type: application/json
token: <token>

{
  "studentId": "<student-id>",
  "toSchool": "<target-school-id>",
  "toClassroom": "<target-classroom-id>",
  "reason": "Family relocation"
}
```

### Error Responses

```json
{
  "ok": false,
  "message": "Error description",
  "errors": ["validation error 1", "validation error 2"]
}
```

### HTTP Status Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (missing/invalid token) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not Found |
| 429 | Too Many Requests (rate limited) |
| 500 | Internal Server Error |

## Database Schema

### User
```javascript
{
  username: String (unique, required),
  email: String (unique, required),
  password: String (hashed, required),
  role: Enum ['superadmin', 'school_admin'],
  school: ObjectId (ref: School),
  isActive: Boolean,
  timestamps: true
}
```

### School
```javascript
{
  name: String (required),
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  phone: String,
  email: String,
  website: String,
  establishedYear: Number,
  description: String,
  isActive: Boolean,
  timestamps: true
}
```

### Classroom
```javascript
{
  name: String (required),
  school: ObjectId (ref: School, required),
  capacity: Number (required),
  grade: String,
  section: String,
  resources: [{
    name: String,
    quantity: Number,
    description: String
  }],
  isActive: Boolean,
  timestamps: true
}
```

### Student
```javascript
{
  firstName: String (required),
  lastName: String (required),
  email: String,
  dateOfBirth: Date,
  gender: Enum ['male', 'female', 'other'],
  school: ObjectId (ref: School, required),
  classroom: ObjectId (ref: Classroom),
  enrollmentDate: Date,
  guardian: {
    name: String,
    relationship: String,
    phone: String,
    email: String
  },
  address: Object,
  transferHistory: [{
    fromSchool: ObjectId,
    toSchool: ObjectId,
    fromClassroom: ObjectId,
    toClassroom: ObjectId,
    transferDate: Date,
    reason: String
  }],
  isActive: Boolean,
  timestamps: true
}
```

## Testing

Run the test suite:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

## Deployment

### Using Docker (Recommended)

1. Build the image:
```bash
docker build -t school-management-api .
```

2. Run with docker-compose:
```bash
docker-compose up -d
```

### Manual Deployment

1. Set up a production MongoDB instance
2. Configure environment variables for production
3. Install PM2 globally: `npm install -g pm2`
4. Start the application: `pm2 start app.js --name school-api`

### Environment Considerations

- Use strong, unique secrets for JWT tokens
- Enable SSL/TLS in production
- Configure proper CORS origins
- Set up database backups
- Monitor application logs

## Assumptions Made

1. First registered user can be a superadmin (for initial setup)
2. School admins must be assigned to exactly one school
3. Students can only be in one classroom at a time
4. Deleting a school requires removing all associated users, classrooms, and students first
5. Transfer history is preserved when students move between schools

## License

ISC
