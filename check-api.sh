#!/bin/bash

# Check if the backend container is running
if ! docker ps | grep -q "3-backend-1"; then
  echo "Backend container is not running!"
  exit 1
fi

echo "=== Checking Docker Manager API Endpoints ==="

# Check the logs for recent API calls
echo -e "\n=== Recent API Calls ==="
docker logs --tail 50 3-backend-1 | grep -E "GET|POST|PUT|DELETE" | grep "/api/"

# Check if there are any errors in the logs
echo -e "\n=== Recent Errors ==="
docker logs --tail 100 3-backend-1 | grep -i "error\|failed\|exception"

# Check the Docker Compose deployment issue
echo -e "\n=== Docker Compose Command Issue ==="
docker exec 3-backend-1 bash -c "cd /app && docker compose version || echo 'Docker Compose not available'"

# Check the container state display feature
echo -e "\n=== Container State Display Feature ==="
echo "Checking if status_details field is present in the Container model:"
docker exec 3-backend-1 bash -c "grep -r 'status_details' /app/src/models/"

# Check the file upload feature
echo -e "\n=== File Upload Feature ==="
echo "Checking if file handling is implemented in the projects route:"
docker exec 3-backend-1 bash -c "grep -r 'files' /app/src/routes/projects.js"

echo -e "\n=== API Check Complete ==="
