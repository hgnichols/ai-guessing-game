# Deploy Everything to Vercel - AI Guessing Game

Yes! You can host both your React frontend and Node.js backend on Vercel. This is the simplest and most cost-effective approach.

## 🏗️ How It Works

- **Frontend**: Static React build served by Vercel
- **Backend**: Express app converted to Vercel serverless functions
- **Database**: Your existing hosted PostgreSQL (unchanged)

## 🚀 One-Platform Deployment

### Step 1: Prepare Your Project

The configuration files are already created:
- `api/index.js` - Serverless function wrapper for your Express app
- `vercel.json` - Configuration for both frontend and backend

### Step 2: Build Backend

First, build your TypeScript backend:
```bash
cd server
npm run build
cd ..
```

### Step 3: Deploy to Vercel

1. **Deploy via GitHub**:
   - Go to [Vercel](https://vercel.com)
   - Sign up/login with GitHub
   - Click "New Project" → Import your repository
   - Vercel will automatically detect the configuration

2. **Or deploy via CLI**:
   ```bash
   npm install -g vercel
   vercel login
   vercel --prod
   ```

### Step 4: Configure Environment Variables

In Vercel dashboard → Settings → Environment Variables:

```env
DATABASE_URL=your-existing-postgres-connection-string
NODE_ENV=production
CORS_ORIGIN=https://your-app.vercel.app
REACT_APP_API_URL=https://your-app.vercel.app
```

### Step 5: Test Your Deployment

- **Frontend**: `https://your-app.vercel.app`
- **Backend API**: `https://your-app.vercel.app/api/health`
- **Game API**: `https://your-app.vercel.app/api/text/game/random-pairs`

## 📁 Project Structure

```
your-project/
├── src/                 # React frontend
├── public/              # Static assets
├── build/               # React build output (generated)
├── server/              # Node.js backend
│   ├── src/
│   ├── dist/            # TypeScript build output
│   └── package.json
├── api/
│   └── index.js         # Vercel function entry point
├── vercel.json          # Vercel configuration
└── package.json         # Frontend dependencies
```

## 🔧 API Routes

Your Express routes will be available at:
- `https://your-app.vercel.app/api/text/entries`
- `https://your-app.vercel.app/api/text/pairs`
- `https://your-app.vercel.app/api/text/game/random-pairs`
- `https://your-app.vercel.app/api/health`

## 💰 Cost: 100% FREE!

- **Vercel Free Tier**:
  - 100GB bandwidth
  - 100GB-hours serverless function execution
  - Unlimited static deployments
  - Custom domains
  - Automatic HTTPS

## ✅ Advantages of Vercel-Only Deployment

1. **Single Platform**: Everything in one place
2. **Zero Configuration**: Automatic builds and deployments
3. **Global CDN**: Fast worldwide performance
4. **Automatic HTTPS**: SSL certificates included
5. **Git Integration**: Deploy on every push
6. **Zero Cost**: Completely free for most applications
7. **Serverless**: No server management needed

## 🔄 Automatic Deployments

- **Production**: Deploys automatically when you push to `main` branch
- **Preview**: Creates preview deployments for pull requests
- **Rollbacks**: Easy one-click rollbacks to previous versions

## 🐛 Troubleshooting

### Common Issues:

1. **Build Failures**:
   - Ensure `server/dist/` exists (run `npm run build` in server folder)
   - Check that all dependencies are in `package.json`

2. **API Not Working**:
   - Verify `DATABASE_URL` is set correctly
   - Check function logs in Vercel dashboard
   - Test API endpoints directly

3. **CORS Issues**:
   - Ensure `CORS_ORIGIN` matches your Vercel domain
   - Frontend and backend are on same domain, so CORS should be minimal

4. **Database Connection**:
   - Verify your existing database connection string
   - Check that database allows connections from Vercel's IP ranges

### Debug Commands:

```bash
# Test locally
vercel dev

# Check build logs
vercel logs

# View function logs
vercel logs --follow
```

## 🔄 Development Workflow

1. **Local Development**:
   ```bash
   npm run dev  # Runs both frontend and backend locally
   ```

2. **Deploy Changes**:
   ```bash
   git add .
   git commit -m "Update feature"
   git push origin main  # Automatically deploys to Vercel
   ```

3. **Monitor**: Check Vercel dashboard for deployment status and logs

## 🎯 Why Choose Vercel for Everything?

- **Simplicity**: One platform, one configuration
- **Performance**: Global edge network
- **Developer Experience**: Excellent tooling and dashboard
- **Cost**: Free tier is very generous
- **Reliability**: 99.99% uptime SLA
- **Scalability**: Automatically scales with traffic

This approach eliminates the complexity of managing multiple platforms while providing enterprise-grade performance and reliability!