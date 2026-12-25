# CivicVoice 🏙️

**A community-driven civic issue reporting and complaint tracking platform.**

CivicVoice helps citizens report local civic problems, explore reported issues, support community concerns, and track complaint resolution.

## 🌐 Live Demo

**[Try CivicVoice here](https://civic-voice-coral-eta.vercel.app/)**

## 📸 Application Preview

### 1. Homepage

![CivicVoice Homepage](public/civicvoice-home.png.png)

### 2. Explore Issues & Interactive Map

![CivicVoice Explore Issues](public/civicvoice-issues.png.png)

### 3. Report a Complaint

![CivicVoice Report Page](public/civicvoice-report.png.png)

### 4. Admin Dashboard

![CivicVoice Admin Dashboard](public/civicvoice-admin.png.png)

## ✨ Features

- **Report Issues:** Submit civic complaints with descriptions, categories, locations, and photos.
- **Explore Issues:** Browse, search, filter, and sort reported complaints.
- **Location Mapping:** View reported issues on an interactive map.
- **Community Support:** Support issues that need attention.
- **Complaint Tracking:** Monitor complaint status from reporting to resolution.
- **My Complaints:** View your submitted complaints.
- **Notifications:** Receive updates when complaint statuses change or issues receive support.
- **User Profiles:** Manage your profile information.
- **Admin Dashboard:** Authorized administrators can review complaints and update their status.

## 🛠️ Tech Stack

- **Frontend:** Next.js, React, TypeScript
- **Styling:** Tailwind CSS
- **Backend & Database:** Supabase
- **Authentication:** Supabase Auth
- **Storage:** Supabase Storage
- **Maps:** React Leaflet, OpenStreetMap
- **Version Control:** Git and GitHub

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/rashmithayadav-26/CivicVoice.git
cd CivicVoice
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Never commit secret or service-role keys.

### 4. Start the development server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## 🔐 Security

- Authentication required for complaint submission.
- Row Level Security (RLS) policies protect database operations.
- Admin permissions are checked before complaint status updates.
- Photo uploads are restricted by user folder, file type, and file size.
- Environment variables are excluded from Git.

## 🎯 Project Objective

CivicVoice aims to encourage community participation and improve visibility into local civic problems through transparent reporting and complaint tracking.

## 👩‍💻 Developer

**Rashmitha Yadav**

B.Tech Computer Science and Engineering (AI & ML)

GitHub: [@rashmithayadav-26](https://github.com/rashmithayadav-26)

---

*Built as a learning project to explore full-stack web development, authentication, databases, and real-world problem solving.*
