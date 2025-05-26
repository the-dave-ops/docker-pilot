#!/bin/bash

# This script will be executed inside the backend container
docker exec -it 3-backend-1 bash -c '
echo "=== Testing Docker Manager API Endpoints ==="

# Function to test an endpoint
test_endpoint() {
  local method=$1
  local endpoint=$2
  local expected_status=$3
  local description=$4
  
  echo -e "\n\033[1;33mTesting: $description\033[0m"
  
  # Make the request using curl
  response=$(curl -s -o /dev/null -w "%{http_code}" -X $method http://localhost:3000/api$endpoint)
  
  if [ "$response" -eq "$expected_status" ]; then
    echo -e "\033[0;32m✓ $method /api$endpoint - Status: $response (Expected: $expected_status)\033[0m"
    return 0
  else
    echo -e "\033[0;31m✗ $method /api$endpoint - Status: $response (Expected: $expected_status)\033[0m"
    return 1
  fi
}

# Test authentication endpoints
test_endpoint "GET" "/auth/me" 200 "Get current user"

# Test VM endpoints
test_endpoint "GET" "/vms" 200 "List all VMs"
test_endpoint "GET" "/vms/scan-containers" 400 "Scan containers (should fail without VM ID)"

# Test projects endpoints
test_endpoint "GET" "/projects" 200 "List all projects"

# Test containers endpoints
test_endpoint "GET" "/containers" 200 "List all containers"

# Check the Docker Compose deployment issue
echo -e "\n\033[1;33mChecking Docker Compose deployment issue\033[0m"
echo "Executing docker compose command directly to see error:"
docker compose version

echo -e "\n\033[1;33mTesting file upload functionality\033[0m"
echo "Creating a test file for upload:"
echo "test content" > /tmp/test-file.txt

echo -e "\n=== API Testing Complete ===\n"
'
