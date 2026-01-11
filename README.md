# Task Management API

A professional TypeScript backend API demonstrating full-stack development skills with PostgreSQL, real-time WebSocket communication, role-based authorisation, and RESTful API design.

## 🚀 Features

- **TypeScript** - Strongly typed codebase with strict mode
- **PostgreSQL + Prisma ORM** - Robust relational database with type-safe queries
- **JWT Authentication** - Secure token-based authentication
- **Role-Based Authorization** - Team-level permissions (Admin, Member, Viewer)
- **Real-time Updates** - WebSocket integration with Socket.io for live task notifications
- **RESTful API** - Well-structured endpoints following REST principles
- **Input Validation** - Zod schemas for request validation
- **Security** - Password hashing with bcrypt, JWT tokens, environment variables
- **Clean Architecture** - Separation of concerns with controllers, services, routes, and middleware

## 🏗️ Architecture Highlights

### Database Design
- **Users** - Authentication and user profiles
- **Teams** - Collaborative workspaces with role-based access
- **Projects** - Team-owned project containers
- **Tasks** - Assignable tasks with status tracking and priorities
- **Many-to-Many Relationships** - Users↔Teams and Users↔Tasks via junction tables

### Permission System
- **ADMIN** - Full control over team resources
- **MEMBER** - Can create and edit projects/tasks
- **VIEWER** - Read-only access to team content

## 📋 Prerequisites

- Node.js >= 18.0.0
- PostgreSQL >= 14.0
- npm or yarn

## 🛠️ Installation

1. Clone the repository:
```bash
git clone https://github.com/mikekhan100/task-management-api.git
cd task-management-api
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env` file in the root directory:
```env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/task_management?schema=public"
DB_PASSWORD=yourpassword
JWT_SECRET=your-super-secret-key-change-this-in-production
PORT=3000
```

4. Set up the database:
```bash
# Create database
createdb task_management

# Run Prisma migrations
npx prisma migrate dev --name init

# Generate Prisma Client
npx prisma generate
```

## 🏃 Running the Application

### Development mode with hot reload:
```bash
npm run dev
```

### Build the project:
```bash
npm run build
```

### Production mode:
```bash
npm start
```

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and receive JWT token

### Teams
- `POST /api/teams` - Create new team (authenticated)
- `GET /api/teams` - Get user's teams
- `GET /api/teams/:id` - Get team details
- `POST /api/teams/:id/members` - Add member to team (admin only)

### Projects
- `POST /api/projects` - Create project in team
- `GET /api/projects/team/:teamId` - Get all projects in team
- `GET /api/projects/:id` - Get project details
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project (admin only)

### Tasks
- `POST /api/tasks` - Create new task
- `GET /api/tasks/project/:projectId` - Get all tasks in project
- `GET /api/tasks/my-tasks` - Get tasks assigned to current user
- `GET /api/tasks/:id` - Get task details
- `PUT /api/tasks/:id` - Update task (status, priority, due date)
- `PUT /api/tasks/:id/assign` - Assign/reassign task to users
- `DELETE /api/tasks/:id` - Delete task (admin only)

### WebSocket Events
Connect to WebSocket with JWT token:
```javascript
const socket = io('http://localhost:3000', {
  auth: { token: 'your-jwt-token' }
});

// Join team room
socket.emit('join-team', teamId);

// Listen for events
socket.on('task-created', (task) => { /* ... */ });
socket.on('task-updated', (task) => { /* ... */ });
socket.on('task-assigned', (task) => { /* ... */ });
```

## 📁 Project Structure
```
task-management-api/
├── src/
│   ├── controllers/       # Request handlers (auth, teams, projects, tasks)
│   ├── routes/            # API route definitions
│   ├── middleware/        # Authentication middleware
│   ├── utils/             # Utility functions (auth, prisma, websocket)
│   └── index.ts           # Application entry point
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── migrations/        # Database migrations
├── dist/                  # Compiled JavaScript (generated)
├── .env                   # Environment variables (not in git)
├── package.json          # Project dependencies
├── tsconfig.json         # TypeScript configuration
└── README.md             # This file
```

## 🗃️ Database Schema
```prisma
User (id, email, passwordHash, name)
  ↓ many-to-many
TeamMembership (userId, teamId, role: ADMIN|MEMBER|VIEWER)
  ↓
Team (id, name, description)
  ↓ one-to-many
Project (id, teamId, name, description, createdBy)
  ↓ one-to-many
Task (id, projectId, title, description, status, priority, dueDate, createdBy)
  ↓ many-to-many
TaskAssignment (taskId, userId)
```

## 🔐 Security Features

- **Password Hashing** - bcrypt with salt rounds
- **JWT Tokens** - 7-day expiration
- **Role-Based Access Control** - Team-level permissions
- **Input Validation** - Zod schemas for all requests
- **SQL Injection Protection** - Prisma ORM with parameterised queries

## 🎯 Key Technical Decisions

1. **Team-level roles** - Simplified permission management vs per-resource permissions
2. **One team per project** - Clearer ownership and reduced complexity
3. **Junction tables** - Flexible many-to-many relationships for team memberships and task assignments
4. **WebSocket rooms per team** - Efficient real-time updates without broadcasting to all users
5. **Prisma ORM** - Type-safe database queries and automatic migrations

## 🚢 Deployment

This API can be deployed to:

### Railway / Render
1. Connect your GitHub repository
2. Set environment variables (DATABASE_URL, JWT_SECRET)
3. Railway/Render will auto-detect the Node.js app

### Manual Deployment
```bash
# Build the project
npm run build

# Set up PostgreSQL database
# Run migrations
npx prisma migrate deploy

# Start production server
npm start
```

## 🧪 Testing

Test the API using the included `api-tests.http` file with your IDE's HTTP client, or use tools like:
- Postman
- Insomnia
- cURL

## 🛠️ Built With

- **Runtime**: Node.js + TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT (jsonwebtoken) + bcrypt
- **Validation**: Zod
- **Real-time**: Socket.io
- **Development**: ts-node-dev, dotenv

## 👤 Author

**Michael Khan**

- GitHub: [@mikekhan100](https://github.com/mikekhan100)
- LinkedIn: [Michael Khan](https://www.linkedin.com/in/mikekhan100/)

## 📝 License

This project is [MIT](LICENSE) licensed.

## ⭐ Show your support

Give a ⭐️ if you like this project!
