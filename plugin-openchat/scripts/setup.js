#!/usr/bin/env node

/**
 * OpenChat Plugin Setup Script
 * Helps users configure the plugin with proper environment variables
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 OpenChat Plugin Setup\n');

// Check if .env exists
const envPath = path.join(__dirname, '..', '.env');
const envExamplePath = path.join(__dirname, '..', '.env.example');

if (!fs.existsSync(envPath)) {
  console.log('📋 Creating .env file from template...');
  fs.copyFileSync(envExamplePath, envPath);
  console.log('✅ Created .env file\n');
} else {
  console.log('✅ .env file already exists\n');
}

// Check for OpenSSL
console.log('🔐 Checking for OpenSSL...');
try {
  execSync('openssl version', { stdio: 'ignore' });
  console.log('✅ OpenSSL is available\n');
} catch (error) {
  console.log('❌ OpenSSL not found. Please install OpenSSL to generate bot keys.\n');
}

// Instructions
console.log('📖 Setup Instructions:');
console.log('');
console.log('1. Generate your bot private key:');
console.log('   openssl ecparam -genkey -name secp256k1 -out private_key.pem');
console.log('');
console.log('2. Get your bot principal:');
console.log('   node ./scripts/report_principal.js private_key.pem');
console.log('');
console.log('3. Get OpenChat configuration:');
console.log('   - Open OpenChat in your browser');
console.log('   - Go to your profile > Advanced > Bot client data');
console.log('   - Copy the values to your .env file');
console.log('');
console.log('4. Register your bot in OpenChat:');
console.log('   - Use the principal from step 2');
console.log('   - Set command endpoint: https://your-domain.com/api/openchat/execute_command');
console.log('   - Set notification endpoint: https://your-domain.com/api/openchat/notify');
console.log('');
console.log('5. Update your .env file with the configuration values');
console.log('');
console.log('6. Start your bot:');
console.log('   bun run dev');
console.log('');
console.log('📚 For more information, see README.md');
console.log('');
console.log('⚠️  Remember to keep your private key secure and never commit it to source control!');
console.log('');