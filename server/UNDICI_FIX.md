# Undici File Global Error Fix

## Problem
The server was failing on deployment with the following error:
```
ReferenceError: File is not defined
    at Object.<anonymous> (/app/node_modules/undici/lib/web/webidl/index.js:512:48)
```

## Root Cause
- The application was using Node.js 18.20.8
- The `cheerio` package dependency includes `undici@7.13.0`
- `undici@7.13.0` expects the `File` global to be available
- The `File` global was introduced in Node.js 20, but doesn't exist in Node.js 18

## Solution
Updated Node.js version from 18 to 20 in all deployment configurations:

### Files Changed:

1. **server/Dockerfile**
   - Changed `FROM node:18-alpine` to `FROM node:20-alpine`

2. **server/nixpacks.toml**
   - Changed `nixPkgs = ["nodejs-18_x", "npm-9_x"]` to `nixPkgs = ["nodejs-20_x", "npm-10_x"]`

3. **server/package.json**
   - Updated engines requirement from `"node": ">=18.0.0"` to `"node": ">=20.0.0"`
   - Updated npm requirement from `"npm": ">=8.0.0"` to `"npm": ">=10.0.0"`

## Deployment Steps
1. Commit all the changes above
2. Push to your repository
3. Redeploy on Railway - it will now use Node.js 20 and the `File` global will be available

## Verification
After deployment, the server should start successfully without the `ReferenceError: File is not defined` error.

## Alternative Solutions (if Node.js 20 is not available)
If you must use Node.js 18, you could:
1. Downgrade `cheerio` to a version that uses an older `undici`
2. Add a polyfill for the `File` global (not recommended)
3. Replace `cheerio` with an alternative HTML parsing library

However, upgrading to Node.js 20 is the recommended solution as it's the current LTS version and provides better performance and security.