#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧹 Clearing React Native and Expo caches...');

try {
  // Clear Expo cache
  console.log('Clearing Expo cache...');
  execSync('npx expo r -c', { stdio: 'inherit' });
  
  // Clear npm cache
  console.log('Clearing npm cache...');
  execSync('npm cache clean --force', { stdio: 'inherit' });
  
  // Clear Metro cache
  console.log('Clearing Metro cache...');
  execSync('npx react-native start --reset-cache', { stdio: 'inherit' });
  
  console.log('✅ Cache cleared successfully!');
  console.log('📱 Now try running your app again with:');
  console.log('   expo start --clear');
  
} catch (error) {
  console.log('⚠️  Some cache clearing operations failed, but this is normal.');
  console.log('📱 Try running your app with:');
  console.log('   expo start --clear');
}
