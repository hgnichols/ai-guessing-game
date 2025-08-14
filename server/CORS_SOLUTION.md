# Permanent CORS Solution for Dynamic Frontend Deployments

## The Problem
Every time your frontend deploys to Vercel, it gets a new URL (like `https://ai-guessing-game-abc123.vercel.app`), requiring you to manually update the `CORS_ORIGIN` environment variable in Railway.

## The Solution
Your backend now supports **automatic CORS handling** for all Vercel deployments without manual updates.

## ✅ What's Been Fixed

### 1. Enhanced CORS Configuration
The server now automatically accepts requests from:
- **Any Vercel deployment URL** matching `*.vercel.app`
- **Custom domains** you specify
- **Wildcard patterns** for flexible matching

### 2. Smart Pattern Matching
The CORS configuration now includes:
```javascript
// Matches any Vercel deployment URL
/^https:\/\/.*\.vercel\.app$/
/^https:\/\/.*-.*\.vercel\.app$/
```

### 3. Wildcard Support
You can now use wildcards in your `CORS_ORIGIN` environment variable:
```
CORS_ORIGIN=https://*.vercel.app,https://yourdomain.com
```

## 🚀 Setup Options

### Option 1: Use Wildcard (Recommended)
Set this in Railway and never update it again:
```
CORS_ORIGIN=https://*.vercel.app
```

### Option 2: Use Multiple Specific Domains
```
CORS_ORIGIN=https://your-app.vercel.app,https://your-app-git-main.vercel.app,https://custom-domain.com
```

### Option 3: No Environment Variable (Automatic)
If you don't set `CORS_ORIGIN`, the server automatically allows:
- All `*.vercel.app` domains
- Your specific deployment URL as fallback

## 🔧 Railway Setup

1. **Go to Railway Dashboard**
2. **Select your backend service**
3. **Go to Variables tab**
4. **Set environment variable**:
   ```
   Name: CORS_ORIGIN
   Value: https://*.vercel.app
   ```
5. **Redeploy your service**

## 🎯 Benefits

### ✅ No More Manual Updates
- Frontend deploys automatically work
- No need to update Railway environment variables
- No more CORS errors on new deployments

### ✅ Flexible Configuration
- Support for wildcards (`*.vercel.app`)
- Support for multiple domains
- Support for custom domains

### ✅ Secure by Default
- Only allows specified patterns
- Maintains security while being flexible
- Credentials support for authentication

## 🧪 Testing

### Test 1: Deploy Frontend
1. Deploy your frontend to Vercel
2. Note the new deployment URL
3. Visit the new URL - it should work immediately

### Test 2: Verify CORS Headers
Check your browser's Network tab:
```
Access-Control-Allow-Origin: https://your-new-deployment.vercel.app
Access-Control-Allow-Credentials: true
```

### Test 3: Backend Health Check
Visit: `https://your-railway-backend.railway.app/health`

## 🐛 Troubleshooting

### Still Getting CORS Errors?
1. **Check Railway Environment Variable**:
   - Ensure `CORS_ORIGIN=https://*.vercel.app` is set
   - Redeploy after setting the variable

2. **Check Frontend URL Format**:
   - Must start with `https://`
   - Must end with `.vercel.app`

3. **Clear Browser Cache**:
   - Hard refresh (Ctrl+F5)
   - Clear browser cache and cookies

### Environment Variable Not Working?
1. **Verify the variable name**: `CORS_ORIGIN` (case-sensitive)
2. **Check the value format**: `https://*.vercel.app`
3. **Redeploy Railway service** after changes

## 📋 Migration Checklist

- [ ] Update Railway `CORS_ORIGIN` to `https://*.vercel.app`
- [ ] Redeploy Railway backend service
- [ ] Test with current Vercel deployment
- [ ] Deploy frontend again to get new URL
- [ ] Verify new deployment works without CORS errors
- [ ] Remove old specific URLs from documentation

## 🔗 Related Files

- [`server/src/server.ts`](server/src/server.ts) - CORS configuration
- [`server/src/types/config.ts`](server/src/types/config.ts) - Type definitions
- [`FRONTEND-RAILWAY-CONFIG.md`](../FRONTEND-RAILWAY-CONFIG.md) - Frontend setup guide

## 🎉 Result

Your frontend deployments now work automatically without any manual CORS configuration updates!