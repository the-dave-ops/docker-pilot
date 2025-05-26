#!/bin/sh
# fix-shell.sh - A script to fix the "c is not a function" error in Docker containers

# Function to execute commands in a container
execute_command() {
  container_id="$1"
  command="$2"
  
  # Try different approaches to execute the command
  
  # Approach 1: Use /bin/sh directly with the command
  docker exec "$container_id" /bin/sh -c "$command" 2>&1
  exit_code=$?
  
  if [ $exit_code -eq 0 ]; then
    exit 0
  fi
  
  # Approach 2: Use /bin/bash if available
  docker exec "$container_id" /bin/bash -c "$command" 2>&1
  exit_code=$?
  
  if [ $exit_code -eq 0 ]; then
    exit 0
  fi
  
  # Approach 3: Try with command utility
  docker exec "$container_id" command "$command" 2>&1
  exit_code=$?
  
  if [ $exit_code -eq 0 ]; then
    exit 0
  fi
  
  # Approach 4: Try direct execution for simple commands
  cmd_parts=($command)
  docker exec "$container_id" ${cmd_parts[@]} 2>&1
  exit_code=$?
  
  exit $exit_code
}

# Main execution
if [ $# -lt 2 ]; then
  echo "Usage: $0 <container_id> <command>"
  exit 1
fi

execute_command "$1" "$2"
