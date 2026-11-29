# FlowFocus — Flowmo.io Replica

A free, open replica of **[flowmo.io](https://flowmo.io)** with **no payment barrier** — all features are unlocked out of the box.

Instead of a rigid Pomodoro countdown, FlowFocus uses the **Flow Focus** method: a stopwatch counts up from `00:00` while you work, and whenever you choose to stop, your break duration is automatically calculated from your focus time using your configured Break Ratio.

**Live App:** [https://flowfocus-108.web.app](https://flowfocus-108.web.app)

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Local Setup](#local-setup)
- [Firebase Setup](#firebase-setup)

---

## Features

- **Flow Focus Stopwatch & Earned Breaks**
  - Counts up from `00:00` with a circular progress ring.
  - Automatically calculates break time on stop (`Math.round(focusSeconds / breakRatio)`, default ratio `8`).
  - Optional **Pause** button, **Auto start break session**, **Skip break**, live timer in the browser tab title, gentle Web Audio chime, and browser notifications when a break ends.
- **Task Management**
  - Create, complete, delete, and select tasks for your focus sessions.
  - Quick task picker modal directly from the timer ring (defaults to `General Focus` when no task is selected).
- **Statistics Dashboard**
  - **Day** view (hourly floating session-range bars across `0–23h`), **Week** view (`Sun–Sat` daily hours), and **Month** view with date navigation, `Today` jump, and interactive hover tooltips.
  - **Total Focus**, **Longest Focus**, and per-task time breakdown.
  - 53-week **Streak Heatmap** tracking **Longest Streak** and **Current Streak**.
- **Light & Dark Theme**
  - Dark theme by default, with a **Light / Dark** toggle in both the sidebar and Settings.
- **Guest Mode & Cloud Sync**
  - Works immediately without an account using `localStorage`.
  - Sign in with Email/Password (plus Sign Up and Forgot Password) to sync tasks, focus sessions, and settings to **Cloud Firestore**.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Backend / Hosting:** Firebase Authentication, Cloud Firestore, Firebase Hosting

---

## Local Setup

### Prerequisites

- **Node.js** (v18 or higher recommended) and **npm**

### 1. Install dependencies

```bash
git clone <your-repo-url>
cd flowfocus
npm install
```

### 2. Configure environment variables (optional for Guest Mode)

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Fill in your Firebase Web App credentials in `.env`:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
```

> **Note:** If you skip `.env`, the app still runs in **Guest Mode** using browser `localStorage`.

### 3. Start the development server

```bash
npm run dev
```

### 4. Build for production

```bash
npm run build
```

---

## Firebase Setup

If you are connecting your own Firebase project:

1. **Create a Firebase Project**
   - Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
   - Add a **Web App** (`</>`) in Project Settings and copy the config values into your `.env` file.

2. **Enable Authentication**
   - In **Authentication → Sign-in method**, enable **Email/Password**.

3. **Create Cloud Firestore & Publish Rules**
   - In **Firestore Database**, create a database.
   - Go to **Firestore Database → Rules**, paste the contents of `firestore.rules`, and click **Publish**:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```

4. **Deploy to Firebase Hosting (optional)**
   - Install the Firebase CLI and log in:
     ```bash
     npm install -g firebase-tools
     firebase login
     ```
   - Update `.firebaserc` with your Firebase project ID if needed, then build and deploy:
     ```bash
     npm run build
     firebase deploy
     ```
