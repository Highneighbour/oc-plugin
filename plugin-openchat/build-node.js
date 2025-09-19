#!/usr/bin/env node

/**
 * Simple Node.js build script for the OpenChat plugin
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🚀 Building OpenChat plugin...');

// Clean dist directory
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
  console.log('✓ Cleaned dist directory');
}

// Create dist directory
fs.mkdirSync(distDir, { recursive: true });

try {
  // Compile TypeScript
  console.log('📝 Compiling TypeScript...');
  execSync('npx tsc --project tsconfig.build.json', { stdio: 'inherit' });
  console.log('✓ TypeScript compilation complete');

  console.log('✅ Build complete!');
  console.log('');
  console.log('📦 Plugin built successfully in ./dist/');
  console.log('');
  console.log('Next steps:');
  console.log('1. Configure your .env file (see .env.example)');
  console.log('2. Run: npm run dev');
  console.log('3. Register your bot in OpenChat');
  
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}