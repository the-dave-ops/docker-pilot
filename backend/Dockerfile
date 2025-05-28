FROM node:18

WORKDIR /app

# Install shell utilities for better container shell access
RUN apt-get update && apt-get install -y \
    coreutils \
    findutils \
    grep \
    procps \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy application code
COPY . .

# Create a shell wrapper script to fix shell access issues
RUN echo '#!/bin/bash' > /usr/local/bin/shell-wrapper.sh && \
    echo '' >> /usr/local/bin/shell-wrapper.sh && \
    echo '# Define functions for common commands' >> /usr/local/bin/shell-wrapper.sh && \
    echo 'alias ls="command ls"' >> /usr/local/bin/shell-wrapper.sh && \
    echo 'alias pwd="command pwd"' >> /usr/local/bin/shell-wrapper.sh && \
    echo 'alias cd="command cd"' >> /usr/local/bin/shell-wrapper.sh && \
    echo 'alias cat="command cat"' >> /usr/local/bin/shell-wrapper.sh && \
    echo 'alias grep="command grep"' >> /usr/local/bin/shell-wrapper.sh && \
    echo 'alias find="command find"' >> /usr/local/bin/shell-wrapper.sh && \
    echo '' >> /usr/local/bin/shell-wrapper.sh && \
    echo '# Execute the command passed to this script' >> /usr/local/bin/shell-wrapper.sh && \
    echo 'exec "$@"' >> /usr/local/bin/shell-wrapper.sh && \
    chmod +x /usr/local/bin/shell-wrapper.sh

# Expose the port the app runs on
EXPOSE 5001

# Command to run the application
CMD ["npm", "start"]
