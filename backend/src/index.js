import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';
import { sequelize } from './models/index.js';
import { initializeAdmin } from './utils/initAdmin.js';

// Import routes
import authRoutes from './routes/auth.js';
import vmRoutes from './routes/virtualMachines.js';
import projectRoutes from './routes/projects.js';
import containerRoutes from './routes/containers.js';

// Initialize environment variables
dotenv.config();

// Create Express app
const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/vms', vmRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/containers', containerRoutes);

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Server is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: err.message || 'Something went wrong on the server',
    error: process.env.NODE_ENV === 'production' ? {} : err
  });
});

// Start the server
const startServer = async () => {
  try {
    // Sync database models with force: true to apply schema changes
    // This will drop and recreate tables if there are changes
    // WARNING: This will delete all data in the tables
    // In production, you would use migrations instead
    console.log('Syncing database models with schema changes...');
    await sequelize.sync({ alter: true });
    console.log('Database synchronized successfully');

    // Initialize admin user if credentials are provided
    await initializeAdmin();

    // Start the server
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
