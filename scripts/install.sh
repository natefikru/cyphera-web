#!/bin/bash

echo "Creating .npmrc file..."
echo "//registry.npmjs.org/:_authToken=${NPM_TOKEN}" > .npmrc

echo "Contents of .npmrc:"
cat .npmrc

echo "NPM_TOKEN value:"
echo ${NPM_TOKEN}

echo "Installing dependencies..."
npm install --legacy-peer-deps 