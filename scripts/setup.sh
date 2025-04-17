#!/bin/bash

# Load environment variables from .env file if it exists
if [ -f .env ]; then
  echo "Loading environment variables from .env file"
  set -o allexport
  source .env
  set +o allexport
fi

echo "Installing dependencies..."
npm install --legacy-peer-deps --no-script 