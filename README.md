# Patrol Module

A full-stack application built with React (frontend) and Node.js/Express (backend).

## Project Structure

```
patrol_module/
├── backend/           # Node.js + Express backend
│   ├── server.js     # Main server file
│   └── package.json  # Backend dependencies
├── frontend/          # React + Vite frontend
│   ├── src/          # Source files
│   │   ├── App.jsx   # Main App component
│   │   ├── main.jsx  # Entry point
│   │   ├── App.css   # App styles
│   │   └── index.css # Global styles
│   ├── index.html    # HTML template
│   ├── vite.config.js # Vite configuration
│   └── package.json  # Frontend dependencies
└── README.md         # This file
```

## Tech Stack

### Backend

- **Node.js** - JavaScript runtime
- **Express** - Web framework
- **CORS** - Cross-Origin Resource Sharing
- **dotenv** - Environment variables

### Frontend

- **React 18** - UI library
- **Vite** - Build tool and dev server
- **Axios** - HTTP client
- **ESLint** - Code linting

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. **Install Backend Dependencies**

   ```bash
   cd backend
   npm install
   ```

2. **Install Frontend Dependencies**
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

- `GET /` - Welcome message
- `GET /api/health` - Health check endpoint
- `GET /api/data` - Sample data endpoint

## Environment Variables

Create a `.env` file in the `backend` directory:

```env
PORT=5000
NODE_ENV=development
```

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
