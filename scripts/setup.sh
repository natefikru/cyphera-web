#!/bin/bash

# Load environment variables from .env file if it exists
if [ -f .env ]; then
  echo "Loading environment variables from .env file"
  set -o allexport
  source .env
  set +o allexport
fi

echo "Creating .npmrc file..."
echo "//registry.npmjs.org/:_authToken=${NPM_TOKEN}" > .npmrc

# Only print first 8 characters of the token followed by asterisks
TOKEN_PREFIX=$(echo ${NPM_TOKEN} | cut -c1-8)
echo "NPM_TOKEN value: ${TOKEN_PREFIX}********"

echo "Installing dependencies..."
npm install --legacy-peer-deps --no-script 