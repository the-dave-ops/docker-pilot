# Docker Manager

A comprehensive dashboard application for managing Docker containers on remote virtual machines via SSH. This application allows you to manage multiple VMs, Docker projects, and containers from a single interface.

## Project Structure

The project is structured into two main components:

### Frontend
- Located in the root directory
- Built with Vite, React, and Tailwind CSS
- Provides a modern UI for managing Docker containers

### Backend
- Located in the `/backend` directory
- Built with Express.js and Sequelize ORM
- Provides a RESTful API for the frontend
- Connects to PostgreSQL for data storage

## Features

- User authentication and authorization
- Virtual machine management with SSH connectivity
- Docker project management
- Container operations (start, stop, restart)
- Container logs and status monitoring
- Environment variable management
- Command execution in containers

## Prerequisites

- Docker and Docker Compose
- Node.js (for development)

## Running the Application

### Using Docker Compose (Recommended)

1. Clone the repository
2. Create `.env` files from the provided `.env.example` files in both the root and backend directories
3. Run the application using Docker Compose:

```bash
docker-compose up -d
```

The application will be available at http://localhost:80

### Development Setup

#### Frontend

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

#### Backend

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Run development server
npm run dev
```

## API Documentation

The backend provides a RESTful API with the following endpoints:

- `/api/auth` - Authentication endpoints
- `/api/vms` - Virtual machine management
- `/api/projects` - Docker project management
- `/api/containers` - Container operations

## Database Schema

The application uses PostgreSQL with the following main entities:

- Users
- Virtual Machines
- Docker Projects
- Containers
- Environment Variables

## License

This project is licensed under the MIT License