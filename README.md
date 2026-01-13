# 💪 Lift Log - Weightlifting Tracker

A simple, beautiful app to track your weightlifting progress.

## Features

- 📅 Calendar view of all training sessions
- 📊 Exercise progression charts (weight & estimated 1RM)
- 🏆 Automatic PR (Personal Record) detection
- ⏱️ Built-in rest timer
- 💾 Workout templates (Push/Pull/Legs)
- 📝 Session & exercise notes
- 🎯 RPE tracking
- 📈 Weekly stats dashboard

## Deploy to Vercel (Free)

### Option A: One-Click Deploy

1. Push this folder to a GitHub repository
2. Go to [vercel.com](https://vercel.com) and sign up with GitHub
3. Click "New Project"
4. Import your GitHub repo
5. Click "Deploy" - that's it!

### Option B: Manual Deploy

1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel` in this folder
3. Follow the prompts

## Local Development

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Tech Stack

- React 18
- Vite
- Tailwind CSS
- Recharts
- localStorage for data persistence

## Data

All data is stored in your browser's localStorage. To backup your data, you can export it from the browser console:

```javascript
console.log(localStorage.getItem('liftlog-sessions'))
```

---

Made with Claude ✨
