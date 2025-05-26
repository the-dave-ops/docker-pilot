#!/bin/bash
# shell-executor.sh - A wrapper script to execute commands in Docker containers
# This script is designed to work around the "c is not a function" error

# Log the command for debugging
echo "Executing command: $@" >&2

# Execute the command directly
eval "$@"
