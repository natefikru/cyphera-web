#!/bin/bash

echo "Creating .npmrc file..."
echo "//registry.npmjs.org/:_authToken=${NPM_TOKEN}" > .npmrc

echo "Installing dependencies..."
npm install --legacy-peer-deps 