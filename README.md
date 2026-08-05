# MediCare — Hospital Appointment Booking System

A modern, responsive hospital appointment booking web app with three roles: **Patient**, **Doctor**, and **Admin**.

Built with **React** (Vite), **Firebase Authentication**, **Cloud Firestore**, and ready for **Firebase Hosting**.

## 🌐 Live Website

Access the deployed app on any device:

**https://hospital-appointment-sys-d1e97.web.app**

## Features

### Patient
- Register / log in
- Browse doctors by specialty, search by name / specialty / qualification
- Book appointments from live available slots
- Reschedule or cancel appointments
- View upcoming appointments and full history
- Personal dashboard with stats

### Doctor
- Log in with doctor invite code
- Manage available time slots (add / delete)
- View appointments and update statuses (confirm, complete, cancel, no-show)

### Admin
- Dashboard with stats and recent appointments
- Full CRUD for doctors, specialties
- Manage users and roles
- View / update all appointments

## Tech stack

- React 18 + React Router 6
- Firebase Authentication
- Cloud Firestore (NoSQL)
- Vite
- Firebase Hosting

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Create a Firebase project

1. Go to https://console.firebase.google.com and create a project.
2. **Authentication** → Get Started → enable **Email/Password** sign-in.
3. **Firestore Database** → Create database (production mode).
4. Add a **Web app** to your project and copy the config values.

### 3. Configure environment variables

```bash
copy .env.example .env
```

Then open `.env` and paste your Firebase config:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

### 4. Deploy Firestore rules & indexes

Apply the included rules and composite indexes so the app can read/write data:

- Copy the contents of `firestore.rules` into **Firestore → Rules** and publish.
- Import `firestore.indexes.json` via **Firestore → Indexes → Create index → Import** (or create the indexes manually — the app shows the exact queries it needs).

> Note: `orderBy` on multiple fields (e.g. appointments by date + time) requires composite indexes. The included `firestore.indexes.json` covers them.

### 5. Create your admin account

The app does **not** allow self-registration as admin. To create the first admin:

1. Register a normal patient account through the UI.
2. In **Firestore → users**, find that document and change its `role` field to `"admin"`.
3. Log out and log back in — you'll now have the Admin dashboard.

### 6. Add doctors

In the **Admin dashboard → Doctors** tab, add doctor records (name, email, specialty). Doctors should then **register** an account using the **same email** plus the doctor invite code.

The default doctor invite code is `MED2026` — change it in `src/config.js`.

### 7. Run locally

```bash
npm run dev
```

Open http://localhost:3000

### 8. Build & preview production bundle

```bash
npm run build
npm run preview
```

## Deploy to Firebase Hosting

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
```

- Choose your project.
- Set **public directory** to `dist`.
- Set **single-page app** to `Yes` (rewrite all routes to `/index.html`).
- Do **not** overwrite `index.html` when prompted.

Then:

```bash
npm run build
firebase deploy --only hosting
```

## Project structure

```
├── firestore.indexes.json     # Composite indexes for the app's queries
├── firestore.rules            # Security rules for Firestore
├── .env.example               # Firebase env template
├── index.html
├── vite.config.js
└── src
    ├── firebase.js            # Firebase init
    ├── config.js              # App constants (doctor invite code)
    ├── App.jsx                # Routes
    ├── main.jsx               # Entry point
    ├── context/AuthContext.jsx
    ├── components/            # Navbar, ProtectedRoute, Spinner, Alert, badges…
    ├── pages
    │   ├── Home.jsx / Login.jsx / Register.jsx / NotFound.jsx
    │   ├── patient/           # Dashboard, FindDoctors, BookAppointment, MyAppointments
    │   ├── doctor/            # DoctorDashboard
    │   └── admin/             # AdminDashboard
    ├── services/              # Firestore data-access layer
    ├── styles/index.css       # Global styles (responsive, mobile-first)
    └── utils/format.js        # Date/time helpers
```

## Data model (Firestore)

| Collection     | Fields                                                                 |
| -------------- | ---------------------------------------------------------------------- |
| `users`        | `name`, `email`, `role` (`patient` \| `doctor` \| `admin`), `createdAt` |
| `specialties`  | `name`, `description`, `createdAt`                                     |
| `doctors`      | `name`, `email`, `phone`, `specialtyId`, `qualification`, `experience`, `bio`, `isActive` |
| `slots`        | `doctorId`, `date` (YYYY-MM-DD), `startTime`, `endTime`, `isBooked`, `appointmentId` |
| `appointments` | `patientId`, `doctorId`, `slotId`, `specialtyId`, `date`, `startTime`, `endTime`, `reason`, `status` (`booked`\|`confirmed`\|`completed`\|`cancelled`\|`noshow`), `notes` |

## Security

- Firestore rules require authentication for all reads/writes.
- Patients can only create appointments; admins manage doctors/specialties; doctors manage their slots.
- `firestore.rules` guards role-based operations server-side (client UI checks are for UX only).
