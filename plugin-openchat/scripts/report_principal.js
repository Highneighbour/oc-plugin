#!/usr/bin/env node

/**
 * Report Principal Script
 * Generates the principal ID from a private key file for bot registration
 */

const fs = require('fs');
const path = require('path');

// Simple implementation to extract principal from PEM file
// In a real implementation, you'd use the proper IC libraries
function reportPrincipal(pemFilePath) {
  if (!fs.existsSync(pemFilePath)) {
    console.error(`❌ Private key file not found: ${pemFilePath}`);
    process.exit(1);
  }

  try {
    const pemContent = fs.readFileSync(pemFilePath, 'utf8');
    
    // Basic validation that this is a PEM file
    if (!pemContent.includes('BEGIN EC PRIVATE KEY') && !pemContent.includes('BEGIN PRIVATE KEY')) {
      console.error('❌ Invalid PEM file format');
      process.exit(1);
    }

    console.log('🔑 Private Key File:', pemFilePath);
    console.log('');
    console.log('⚠️  To get the actual principal, you need to use the proper IC libraries.');
    console.log('   This script is a placeholder. For the real implementation:');
    console.log('');
    console.log('1. Install the IC SDK:');
    console.log('   sh -ci "$(curl -fsSL https://internetcomputer.org/install.sh)"');
    console.log('');
    console.log('2. Use dfx to get the principal:');
    console.log('   dfx identity import bot-identity private_key.pem');
    console.log('   dfx identity use bot-identity');
    console.log('   dfx identity get-principal');
    console.log('');
    console.log('Or use the @dfinity/identity and @dfinity/principal libraries:');
    console.log('');
    console.log('```javascript');
    console.log('import { Secp256k1KeyIdentity } from "@dfinity/identity";');
    console.log('import { readFileSync } from "fs";');
    console.log('');
    console.log('const keyPair = Secp256k1KeyIdentity.fromPem(readFileSync("private_key.pem", "utf8"));');
    console.log('const principal = keyPair.getPrincipal().toString();');
    console.log('console.log("Principal:", principal);');
    console.log('```');
    console.log('');
    console.log('📚 See: https://internetcomputer.org/docs/current/developer-docs/integrations/internet-identity/');

  } catch (error) {
    console.error('❌ Error reading private key file:', error.message);
    process.exit(1);
  }
}

// Main execution
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.log('Usage: node report_principal.js <path-to-pem-file>');
    console.log('');
    console.log('Example:');
    console.log('  node report_principal.js private_key.pem');
    process.exit(1);
  }

  const pemFilePath = args[0];
  reportPrincipal(pemFilePath);
}

module.exports = { reportPrincipal };