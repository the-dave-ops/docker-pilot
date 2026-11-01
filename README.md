# Docker Pilot

<p align="center">
  <a href="https://github.com/the-dave-ops/docker-pilot/actions/workflows/ci.yml"><img src="https://github.com/the-dave-ops/docker-pilot/actions/workflows/ci.yml/badge.svg" alt="CI Status" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-Non--Commercial-blue.svg" alt="Non-Commercial License" /></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg" alt="Node.js Version" /></a>
  <a href="https://github.com/the-dave-ops/docker-pilot"><img src="https://img.shields.io/badge/status-alpha-orange.svg" alt="Development Status" /></a>
  <a href="./SECURITY.md"><img src="https://img.shields.io/badge/security-policy-blueviolet.svg" alt="Security Policy" /></a>
</p>

> ⚠️ **Development Status**: This project is currently in **alpha/development** stage. Some features may not work as expected and breaking changes may occur. Use in production at your own risk.

A comprehensive dashboard for managing Docker Compose projects across multiple virtual machines via SSH. Centralize control of your distributed Docker infrastructure from a single, modern web interface.


## ✨ Features

- 🖥️ **Multi-VM Management**: Manage Docker containers across multiple remote VMs
- 🔐 **SSH Connectivity**: Secure SSH connections to remote machines
- 📦 **Docker Compose Support**: Full support for Docker Compose projects
- 🔄 **Container Operations**: Start, stop, restart containers with ease
- 📊 **Real-time Monitoring**: View container logs and status
- 👥 **User Management**: Authentication and authorization system
- ⚙️ **Environment Variables**: Manage environment configurations
- 📝 **Command Execution**: Execute commands inside containers
- 🎨 **Modern UI**: Built with React and Tailwind CSS

## 📸 Screenshots

### Dashboard
![Docker Pilot Dashboard](images/docker-pilot-dashboard.png)
*Main dashboard showing overview of all VMs and containers*

### Virtual Machines
![VM Management](images/docker-pilot-vm-page.png)
*Manage and monitor your virtual machines*

![Add VM](images/docker-pilot-add-vm.png)
*Easy VM addition with SSH configuration*

### Docker Projects
![Docker Projects](images/docker-pilot-projects.png)
*View and manage all Docker Compose projects across VMs*

### Containers
![Container Management](images/docker-pilot-containers.png)
*Real-time container status and operations*

### Docker Compose Editor
![Compose Editor](images/docker-compose-editor.png)
*Built-in editor for Docker Compose files*

### App Catalog
![App Catalog](images/docker-pilot-app-catalog.png)
*Browse and deploy pre-configured applications*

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

## 📦 Prerequisites

- **Docker** and **Docker Compose** (v2.0+)
- **Node.js** 18.0.0 or higher
- **PostgreSQL** 14+ (or use the included Docker setup)
- **SSH access** to target VMs
- **npm** or **yarn** package manager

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

## ⚠️ Known Issues

As this project is in active development, please be aware of the following:

- Some features may be incomplete or unstable
- API endpoints may change without notice
- Database schema may undergo breaking changes
- SSH connection handling needs improvement
- Error handling and validation need enhancement

Please check the [Issues](https://github.com/the-dave-ops/docker-pilot/issues) page for a complete list of known bugs and planned improvements.

## 🛣️ Roadmap

- [ ] Improve SSH connection stability
- [ ] Add container resource monitoring (CPU, Memory)
- [ ] Implement container networking visualization
- [ ] Add support for Docker Swarm
- [ ] Kubernetes integration
- [ ] Multi-user collaboration features
- [ ] Notification system for container events
- [ ] Backup and restore functionality
- [ ] API documentation with Swagger
- [ ] Comprehensive test coverage

## 🤝 Contributing

Contributions are welcome! This project is in early development and needs help in many areas.

### How to Contribute

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow the existing code style
- Add comments for complex logic
- Test your changes thoroughly
- Update documentation as needed

### Areas Needing Help

- Bug fixes and stability improvements
- UI/UX enhancements
- Documentation
- Test coverage
- Security improvements
- Performance optimization

## 🔒 Security

**Important Security Notes:**

- Never commit `.env` files with real credentials
- Always use SSH keys instead of passwords when possible
- Keep your dependencies up to date
- Review and audit SSH connections carefully
- Use strong passwords for database and user accounts
- Enable HTTPS in production deployments

If you discover a security vulnerability, please follow the confidential reporting process in our [Security Policy](./SECURITY.md) instead of opening a public issue.

## 📝 License

This project is licensed under a **Non-Commercial License**.

**Free for:**
- ✅ Personal use by individuals
- ✅ Educational purposes
- ✅ Non-profit organizations
- ✅ Open-source contributions

**Not allowed without permission:**
- ❌ Commercial use by companies or enterprises
- ❌ Selling the software or derivatives
- ❌ Using in commercial products or services
- ❌ Corporate/enterprise environments

**Need commercial use?** Contact the maintainers for a commercial license.

See the [LICENSE](LICENSE) file for complete details.

## 💬 Support

For questions, issues, or suggestions:

- Open an [Issue](https://github.com/the-dave-ops/docker-pilot/issues)
- Start a [Discussion](https://github.com/the-dave-ops/docker-pilot/discussions)

## ⭐ Acknowledgments

- Built with [React](https://reactjs.org/), [Vite](https://vitejs.dev/), and [Tailwind CSS](https://tailwindcss.com/)
- Backend powered by [Express.js](https://expressjs.com/) and [Sequelize](https://sequelize.org/)
- UI components from [Radix UI](https://www.radix-ui.com/)

---

**Note**: This is an open-source project under active development. Contributions, feedback, and bug reports are highly appreciated!