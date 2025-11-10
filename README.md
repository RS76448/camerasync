# Patrol Module

A full-stack application built with React (frontend) and Node.js/Express (backend).

## Project Structure

```
patrol_module/
├── backend/                    # Node.js + Express backend
│   ├── config/
│   │   └── database.js        # Database connection configuration
│   ├── models/
│   │   └── patrolModel.js     # Patrol data model
│   ├── routes/
│   │   └── patrolRoutes.js    # Patrol API routes
│   ├── database/
│   │   └── schema.sql         # Database schema and sample data
│   ├── server.js              # Main server file
│   ├── .env.example           # Environment variables template
│   └── package.json           # Backend dependencies
├── frontend/                   # React + Vite frontend
│   ├── src/                   # Source files
│   │   ├── App.jsx            # Main App component
│   │   ├── main.jsx           # Entry point
│   │   ├── App.css            # App styles
│   │   └── index.css          # Global styles
│   ├── index.html             # HTML template
│   ├── vite.config.js         # Vite configuration
│   └── package.json           # Frontend dependencies
└── README.md                  # This file
```

## Tech Stack

### Backend

- **Node.js** - JavaScript runtime
- **Express** - Web framework
- **MySQL2** - MySQL database driver
- **CORS** - Cross-Origin Resource Sharing
- **dotenv** - Environment variables

### Frontend

- **React 18** - UI library
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **Axios** - HTTP client
- **ESLint** - Code linting

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- MySQL Server (v5.7 or higher)

### Installation

1. **Setup MySQL Database**

   - Make sure MySQL server is running
   - Run the database schema:

   ```bash
   mysql -u root -p < backend/database/schema.sql
   ```

   This will create the `patrol_module` database and `patrols` table with sample data.

2. **Configure Backend Environment**

   - Create a `.env` file in the `backend` directory:

   ```bash
   cd backend
   cp .env.example .env
   ```

   - Update `.env` with your database credentials:

   ```env
   PORT=5000
   NODE_ENV=development
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=patrol_module
   ```

3. **Install Backend Dependencies**

   ```bash
   cd backend
   npm install
   ```

4. **Install Frontend Dependencies**
   ```bash
   cd frontend
   npm install
   ```

### Running the Application

You'll need to run both the backend and frontend servers:

1. **Start the Backend Server**

   ```bash
   cd backend
   npm run dev
   ```

   The backend will run on `http://localhost:5000`

2. **Start the Frontend Development Server** (in a new terminal)

   ```bash
   cd frontend
   npm run dev
   ```

   The frontend will run on `http://localhost:3000`

3. **Open your browser** and navigate to `http://localhost:3000`

## Available Scripts

### Backend

- `npm start` - Start the production server
- `npm run dev` - Start the development server with nodemon

### Frontend

- `npm run dev` - Start the development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## API Endpoints

### General

- `GET /` - Welcome message
- `GET /api/health` - Health check endpoint
- `GET /api/data` - Sample data endpoint

### Patrol Routes (`/api/patrols`)

- `GET /api/patrols` - Get all patrol records
- `GET /api/patrols/:id` - Get a specific patrol by ID
- `POST /api/patrols` - Create a new patrol record
- `PUT /api/patrols/:id` - Update an existing patrol
- `DELETE /api/patrols/:id` - Delete a patrol record

### Example API Requests

**Create a new patrol:**

```bash
curl -X POST http://localhost:5000/api/patrols \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Security Check",
    "location": "Main Building",
    "status": "active",
    "notes": "Regular security patrol"
  }'
```

**Get all patrols:**

```bash
curl http://localhost:5000/api/patrols
```

**Update a patrol:**

```bash
curl -X PUT http://localhost:5000/api/patrols/1 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Updated Patrol",
    "location": "North Wing",
    "status": "completed",
    "notes": "Completed successfully"
  }'
```

## Database Schema

The `patrols` table structure:

| Column     | Type      | Description                           |
| ---------- | --------- | ------------------------------------- |
| id         | INT       | Primary key (auto-increment)          |
| name       | VARCHAR   | Patrol name                           |
| location   | VARCHAR   | Patrol location                       |
| status     | ENUM      | pending, active, completed, cancelled |
| notes      | TEXT      | Additional notes                      |
| created_at | TIMESTAMP | Record creation time                  |
| updated_at | TIMESTAMP | Last update time                      |

## Development

The frontend is configured to proxy API requests to the backend. All requests to `/api/*` will be forwarded to `http://localhost:5000`.

## Building for Production

1. **Build the frontend**

   ```bash
   cd frontend
   npm run build
   ```

2. **The production files will be in** `frontend/dist/`

3. **You can serve the built frontend from the backend** by adding static file serving in `server.js`

## License

ISC
