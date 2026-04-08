#!/bin/bash
# Start both backend and frontend for local development.
# Usage: ./start.sh

set -e

echo "Starting Patient Onboarding Agent..."
echo ""

# Backend
echo "[1/2] Starting backend on :8000..."
cd backend
source venv/bin/activate
uvicorn app.main:app --reload --port 8000 &
BACKEND_PID=$!
cd ..

# Frontend
echo "[2/2] Starting frontend on :3000..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "Backend:   http://localhost:8000/graphql"
echo "Frontend:  http://localhost:3000"
echo "Health:    http://localhost:8000/health"
echo ""
echo "Press Ctrl+C to stop both."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
wait
