import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Create Sequelize instance
export const sequelize = new Sequelize(
  process.env.DB_NAME || 'docker_manager',
  process.env.DB_USER || 'postgres',
  process.env.DB_PASSWORD || 'postgres',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

// Import models
import User from './user.js';
import VirtualMachine from './virtualMachine.js';
import DockerProject from './dockerProject.js';
import Container from './container.js';
import EnvVariable from './envVariable.js';

// Initialize models
User.init(sequelize);
VirtualMachine.init(sequelize);
DockerProject.init(sequelize);
Container.init(sequelize);
EnvVariable.init(sequelize);

// Define associations
User.associate();
VirtualMachine.associate();
DockerProject.associate();
Container.associate();
EnvVariable.associate();

// Export models
export { User, VirtualMachine, DockerProject, Container, EnvVariable };
