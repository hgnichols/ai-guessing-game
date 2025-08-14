const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Testing Railway deployment configuration...\n');

// Check if required files exist
const requiredFiles = [
  'package.json',
  'railway.json',
  'nixpacks.toml',
  'Dockerfile',
  '.dockerignore',
  'prisma/schema.prisma',
  'src/server.ts',
  'src/app.ts'
];

console.log('📁 Checking required files...');
let allFilesExist = true;

requiredFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - MISSING`);
    allFilesExist = false;
  }
});

if (!allFilesExist) {
  console.log('\n❌ Some required files are missing. Please ensure all files are present.');
  process.exit(1);
}

// Check package.json scripts
console.log('\n📦 Checking package.json scripts...');
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));

const requiredScripts = ['build', 'start', 'railway:build', 'railway:start'];
requiredScripts.forEach(script => {
  if (packageJson.scripts[script]) {
    console.log(`✅ ${script}: ${packageJson.scripts[script]}`);
  } else {
    console.log(`❌ ${script} - MISSING`);
  }
});

// Test build process
console.log('\n🔨 Testing build process...');
try {
  console.log('Installing dependencies...');
  execSync('npm install', { stdio: 'inherit' });
  
  console.log('Generating Prisma client...');
  execSync('npx prisma generate', { stdio: 'inherit' });
  
  console.log('Building TypeScript...');
  execSync('npm run build', { stdio: 'inherit' });
  
  console.log('✅ Build process completed successfully!');
} catch (error) {
  console.log('❌ Build process failed:', error.message);
  process.exit(1);
}

// Check environment variables
console.log('\n🔧 Environment variables check...');
const requiredEnvVars = ['DATABASE_URL', 'NODE_ENV', 'CORS_ORIGIN'];

console.log('Required environment variables for production:');
requiredEnvVars.forEach(envVar => {
  console.log(`- ${envVar}`);
});

console.log('\n✅ Deployment configuration test completed successfully!');
console.log('\n📋 Next steps:');
console.log('1. Push your code to GitHub/GitLab');
console.log('2. Create a new Railway project');
console.log('3. Connect your repository');
console.log('4. Add PostgreSQL database service');
console.log('5. Set environment variables');
console.log('6. Deploy!');
console.log('\nSee RAILWAY_DEPLOYMENT.md for detailed instructions.');