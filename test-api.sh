#!/bin/bash

# Set the base URL for the API
BASE_URL="http://localhost:3000/api"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[0;33m'
NC='\033[0m' # No Color

# Function to make API requests and check response
test_endpoint() {
  local method=$1
  local endpoint=$2
  local data=$3
  local description=$4
  
  echo -e "${YELLOW}Testing: ${description}${NC}"
  
  if [ "$method" == "GET" ]; then
    response=$(curl -s -w "\n%{http_code}" -X GET "${BASE_URL}${endpoint}" -H "Content-Type: application/json")
  else
    response=$(curl -s -w "\n%{http_code}" -X ${method} "${BASE_URL}${endpoint}" -H "Content-Type: application/json" -d "${data}")
  fi
  
  http_code=$(echo "$response" | tail -n1)
  body=$(echo "$response" | sed '$d')
  
  if [[ $http_code -ge 200 && $http_code -lt 300 ]]; then
    echo -e "${GREEN}✓ ${method} ${endpoint} - Status: ${http_code}${NC}"
    echo "$body" | jq '.' 2>/dev/null || echo "$body"
    return 0
  else
    echo -e "${RED}✗ ${method} ${endpoint} - Status: ${http_code}${NC}"
    echo "$body" | jq '.' 2>/dev/null || echo "$body"
    return 1
  fi
  
  echo ""
}

echo "=== Testing Docker Manager API ==="

# Test authentication endpoints
test_endpoint "GET" "/auth/me" "" "Get current user"

# Test VM endpoints
test_endpoint "GET" "/vms" "" "List all VMs"

# Test projects endpoints
test_endpoint "GET" "/projects" "" "List all projects"

# Test containers endpoints
test_endpoint "GET" "/containers" "" "List all containers"

# Check for container state display
echo -e "\n${YELLOW}Checking container state display functionality:${NC}"
container_response=$(curl -s "${BASE_URL}/containers" -H "Content-Type: application/json")
if echo "$container_response" | grep -q "status_details"; then
  echo -e "${GREEN}✓ Container state display feature is working${NC}"
else
  echo -e "${RED}✗ Container state display feature may not be working${NC}"
fi

# Check for file upload fields in project creation
echo -e "\n${YELLOW}Checking file upload functionality in Docker Compose projects:${NC}"
project_response=$(curl -s "${BASE_URL}/projects" -H "Content-Type: application/json")
if echo "$project_response" | grep -q "files"; then
  echo -e "${GREEN}✓ File upload feature appears to be implemented${NC}"
else
  echo -e "${YELLOW}⚠ Could not verify file upload feature from API response${NC}"
fi

echo -e "\n=== API Testing Complete ==="
