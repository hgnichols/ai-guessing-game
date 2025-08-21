#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const BALANCE_FILE = path.join(__dirname, 'game-balance.json');

// Create readline interface for user input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Helper function to ask questions
function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

// Helper function to validate positive integer
function validatePositiveInteger(value, fieldName) {
  const num = parseInt(value);
  if (isNaN(num) || num <= 0) {
    throw new Error(`${fieldName} must be a positive integer. Got: ${value}`);
  }
  return num;
}

// Load current balance configuration
function loadBalance() {
  try {
    if (!fs.existsSync(BALANCE_FILE)) {
      console.log('⚠️  Balance file not found. Creating default configuration...');
      const defaultConfig = {
        challenge: {
          targetScore: 8,
          maxAttempts: 12
        },
        classic: {
          totalRounds: 10
        },
        daily: {
          note: "Daily mode uses the number of text pairs from the daily game data"
        }
      };
      fs.writeFileSync(BALANCE_FILE, JSON.stringify(defaultConfig, null, 2));
      return defaultConfig;
    }
    
    const data = fs.readFileSync(BALANCE_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('❌ Error loading balance configuration:', error.message);
    process.exit(1);
  }
}

// Save balance configuration
function saveBalance(config) {
  try {
    fs.writeFileSync(BALANCE_FILE, JSON.stringify(config, null, 2));
    console.log('✅ Game balance configuration updated successfully!');
  } catch (error) {
    console.error('❌ Error saving balance configuration:', error.message);
    process.exit(1);
  }
}

// Display current configuration
function displayCurrentConfig(config) {
  console.log('\n📊 Current Game Balance Configuration:');
  console.log('=====================================');
  console.log(`🎯 Challenge Mode:`);
  console.log(`   • Target Score (correct answers to win): ${config.challenge.targetScore}`);
  console.log(`   • Max Attempts (total questions allowed): ${config.challenge.maxAttempts}`);
  console.log(`🎮 Classic Mode:`);
  console.log(`   • Total Rounds: ${config.classic.totalRounds}`);
  console.log(`📅 Daily Mode:`);
  console.log(`   • Uses dynamic number of text pairs from daily game data`);
  console.log('=====================================\n');
}

// Main interactive function
async function main() {
  console.log('🎮 Game Balance Configuration Tool');
  console.log('==================================\n');

  // Parse command line arguments
  const args = process.argv.slice(2);
  
  // Check for help flag
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node update-game-balance.js [options]');
    console.log('');
    console.log('Options:');
    console.log('  --help, -h              Show this help message');
    console.log('  --challenge <target> <max>  Set challenge mode values directly');
    console.log('  --classic <rounds>      Set classic mode rounds directly');
    console.log('  --show                  Show current configuration and exit');
    console.log('');
    console.log('Examples:');
    console.log('  node update-game-balance.js --challenge 10 15');
    console.log('  node update-game-balance.js --classic 8');
    console.log('  node update-game-balance.js --show');
    console.log('');
    process.exit(0);
  }

  const config = loadBalance();

  // Handle --show flag
  if (args.includes('--show')) {
    displayCurrentConfig(config);
    process.exit(0);
  }

  // Handle direct command line arguments
  const challengeIndex = args.indexOf('--challenge');
  const classicIndex = args.indexOf('--classic');

  if (challengeIndex !== -1) {
    try {
      const targetScore = validatePositiveInteger(args[challengeIndex + 1], 'Target Score');
      const maxAttempts = validatePositiveInteger(args[challengeIndex + 2], 'Max Attempts');
      
      // Validate that target score is not greater than max attempts
      if (targetScore > maxAttempts) {
        throw new Error('Target score cannot be greater than max attempts');
      }
      
      config.challenge.targetScore = targetScore;
      config.challenge.maxAttempts = maxAttempts;
      
      console.log(`✅ Challenge mode updated: Target Score = ${targetScore}, Max Attempts = ${maxAttempts}`);
      saveBalance(config);
      process.exit(0);
    } catch (error) {
      console.error('❌ Error:', error.message);
      console.log('Usage: --challenge <targetScore> <maxAttempts>');
      process.exit(1);
    }
  }

  if (classicIndex !== -1) {
    try {
      const totalRounds = validatePositiveInteger(args[classicIndex + 1], 'Total Rounds');
      
      config.classic.totalRounds = totalRounds;
      
      console.log(`✅ Classic mode updated: Total Rounds = ${totalRounds}`);
      saveBalance(config);
      process.exit(0);
    } catch (error) {
      console.error('❌ Error:', error.message);
      console.log('Usage: --classic <totalRounds>');
      process.exit(1);
    }
  }

  // Interactive mode
  displayCurrentConfig(config);

  console.log('What would you like to update?');
  console.log('1. Challenge Mode (target score and max attempts)');
  console.log('2. Classic Mode (total rounds)');
  console.log('3. Exit without changes');

  const choice = await askQuestion('Enter your choice (1-3): ');

  switch (choice) {
    case '1':
      console.log('\n🎯 Updating Challenge Mode Configuration');
      console.log('Challenge mode: Players need to reach the target score to win, or they lose when max attempts is reached.');
      
      const targetScore = await askQuestion(`Enter target score (correct answers required to win) [current: ${config.challenge.targetScore}]: `);
      const maxAttempts = await askQuestion(`Enter max attempts (total questions allowed) [current: ${config.challenge.maxAttempts}]: `);

      try {
        if (targetScore) {
          config.challenge.targetScore = validatePositiveInteger(targetScore, 'Target Score');
        }
        if (maxAttempts) {
          config.challenge.maxAttempts = validatePositiveInteger(maxAttempts, 'Max Attempts');
        }

        // Validate that target score is not greater than max attempts
        if (config.challenge.targetScore > config.challenge.maxAttempts) {
          throw new Error('Target score cannot be greater than max attempts');
        }

        console.log(`\n✅ Challenge mode will be updated to:`);
        console.log(`   • Target Score: ${config.challenge.targetScore}`);
        console.log(`   • Max Attempts: ${config.challenge.maxAttempts}`);
        
        const confirm = await askQuestion('Confirm these changes? (y/N): ');
        if (confirm.toLowerCase() === 'y' || confirm.toLowerCase() === 'yes') {
          saveBalance(config);
        } else {
          console.log('❌ Changes cancelled.');
        }
      } catch (error) {
        console.error('❌ Error:', error.message);
      }
      break;

    case '2':
      console.log('\n🎮 Updating Classic Mode Configuration');
      console.log('Classic mode: Players play exactly the specified number of rounds.');
      
      const totalRounds = await askQuestion(`Enter total rounds [current: ${config.classic.totalRounds}]: `);

      try {
        if (totalRounds) {
          config.classic.totalRounds = validatePositiveInteger(totalRounds, 'Total Rounds');
        }

        console.log(`\n✅ Classic mode will be updated to:`);
        console.log(`   • Total Rounds: ${config.classic.totalRounds}`);
        
        const confirm = await askQuestion('Confirm these changes? (y/N): ');
        if (confirm.toLowerCase() === 'y' || confirm.toLowerCase() === 'yes') {
          saveBalance(config);
        } else {
          console.log('❌ Changes cancelled.');
        }
      } catch (error) {
        console.error('❌ Error:', error.message);
      }
      break;

    case '3':
      console.log('👋 Exiting without changes.');
      break;

    default:
      console.log('❌ Invalid choice. Exiting.');
      break;
  }

  rl.close();
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n👋 Goodbye!');
  rl.close();
  process.exit(0);
});

// Run the main function
main().catch((error) => {
  console.error('❌ Unexpected error:', error);
  rl.close();
  process.exit(1);
});