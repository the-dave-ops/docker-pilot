# Contributing to Docker Pilot

Thank you for your interest in contributing to Docker Pilot! This document provides guidelines for contributing to this project.

## 🚀 Getting Started

### Prerequisites

- Node.js 18.0.0 or higher
- Docker and Docker Compose
- PostgreSQL (or use Docker setup)
- Git

### Development Setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/the-dave-ops/docker-pilot.git
   cd docker-pilot
   ```

2. Install dependencies:
   ```bash
   # Frontend
   npm install
   
   # Backend
   cd backend
   npm install
   cd ..
   ```

3. Set up environment variables:
   ```bash
   # Copy example files
   cp .env.example .env
   cp backend/.env.example backend/.env
   
   # Edit the files with your configuration
   ```

4. Start the development environment:
   ```bash
   # Using Docker Compose (recommended)
   docker-compose up -d
   
   # Or run frontend and backend separately
   npm run dev              # Frontend
   cd backend && npm run dev  # Backend
   ```

## 📋 How to Contribute

### Reporting Bugs

If you find a bug, please open an issue with:
- Clear, descriptive title
- Steps to reproduce
- Expected vs actual behavior
- Your environment (OS, Node version, Docker version)
- Screenshots if applicable
- Error messages or logs

### Suggesting Features

We welcome feature suggestions! Please open an issue with:
- Clear description of the feature
- Use case and benefits
- Possible implementation approach
- Any examples from other tools

### Pull Requests

1. **Create a branch** from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/bug-description
   ```

2. **Make your changes**:
   - Follow the existing code style
   - Add comments for complex logic
   - Keep changes focused and atomic
   - Write meaningful commit messages

3. **Test your changes**:
   - Test manually in development mode
   - Ensure no console errors
   - Test with Docker if applicable
   - Verify existing features still work

4. **Commit your changes**:
   ```bash
   git add .
   git commit -m "feat: add amazing feature"
   # or
   git commit -m "fix: resolve container restart issue"
   ```

5. **Push and create PR**:
   ```bash
   git push origin feature/your-feature-name
   ```
   Then open a Pull Request on GitHub

### Commit Message Guidelines

Use conventional commits format:

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

Examples:
```
feat: add container resource monitoring
fix: resolve SSH connection timeout issue
docs: update installation instructions
refactor: improve error handling in VM service
```

## 🎯 Areas Needing Help

### High Priority
- **SSH Connection Stability**: Improve connection handling and error recovery
- **Error Handling**: Better error messages and validation
- **Testing**: Add unit and integration tests
- **Documentation**: API documentation, user guides

### Medium Priority
- **UI/UX Improvements**: Better user experience and design
- **Performance**: Optimize database queries and API responses
- **Security**: Security audits and improvements
- **Monitoring**: Add container resource monitoring

### Low Priority
- **Features**: New features from the roadmap
- **Refactoring**: Code cleanup and optimization
- **Accessibility**: Improve accessibility features

## 💻 Code Style Guidelines

### JavaScript/React
- Use ES6+ features
- Use functional components with hooks
- Follow React best practices
- Use meaningful variable and function names
- Add JSDoc comments for complex functions

### CSS/Tailwind
- Use Tailwind utility classes when possible
- Keep custom CSS minimal
- Follow mobile-first approach
- Maintain consistent spacing

### Backend/API
- Use RESTful conventions
- Validate all inputs
- Handle errors gracefully
- Add appropriate logging
- Use async/await for asynchronous operations

## 🧪 Testing

Currently, the project lacks comprehensive tests. Contributions to improve test coverage are highly appreciated!

### Running Tests
```bash
# Frontend tests (when available)
npm test

# Backend tests (when available)
cd backend && npm test
```

## 📚 Documentation

When contributing, please update documentation:
- Update README.md if adding features
- Add JSDoc comments for functions
- Update API documentation
- Add inline comments for complex logic

## 🔒 Security

- Never commit sensitive data (.env files, credentials, keys)
- Use environment variables for configuration
- Follow security best practices
- Report security vulnerabilities privately

## 🤝 Code of Conduct

- Be respectful and inclusive
- Welcome newcomers and help them learn
- Focus on constructive feedback
- Assume good intentions

## ❓ Questions?

If you have questions:
- Open a [Discussion](https://github.com/the-dave-ops/docker-pilot/discussions)
- Check existing [Issues](https://github.com/the-dave-ops/docker-pilot/issues)
- Read the [README](README.md)

## 🎉 Recognition

Contributors will be recognized in:
- GitHub contributors page
- Release notes
- Project documentation

Thank you for contributing to Docker Pilot! 🚀
