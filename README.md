# FixFlow – Community Complaint Management System

FixFlow is a web-based complaint management system designed to make it easier for people to report everyday community issues and track their progress.

Whether it's a damaged road, water supply problem, garbage issue, or a broken streetlight, citizens can submit complaints through the platform. Administrators can review complaints, assign them to workers, and monitor their progress. Workers can view their assigned tasks and update their status.

The main goal of this project is to make complaint management more organized and transparent.

## Features

- User registration and login
- Role-based dashboards for Citizens, Admins, and Workers
- Submit complaints with descriptions, categories, locations, and images
- Track complaint status
- Admin dashboard to view and manage complaints
- Create and manage worker accounts
- Assign complaints to workers
- Workers can update complaint progress
- Dashboard statistics for complaint tracking

## Tech Stack

**Frontend**
- React.js
- CSS
- Vite

**Backend**
- Node.js
- Express.js

**Database**
- MongoDB
- Mongoose

**Authentication & Other Tools**
- JWT
- bcryptjs
- Multer

## Getting Started

Follow these steps to run FixFlow on your local machine.

### 1. Clone the repository

```bash
git clone https://github.com/ayush967552543/FixFlow.git
cd FixFlow
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder:

```env
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/fixflow
JWT_SECRET=your_secret_key
```

Make sure MongoDB is running before starting the backend.

Start the backend:

```bash
node server.js
```

The backend will run at `http://localhost:5001`.

### 3. Set up the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL shown in your terminal, usually:

`http://localhost:5173`

## User Roles

| Role | What they can do |
|---|---|
| Citizen | Submit complaints and track their status |
| Admin | View complaints, create workers, and assign tasks |
| Worker | View assigned complaints and update their status |

## Project Structure

```text
FixFlow/
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── App.jsx
│       ├── App.css
│       ├── index.css
│       └── main.jsx
│
├── server/
│   ├── models/
│   ├── routes/
│   ├── uploads/
│   ├── server.js
│   └── package.json
│
└── README.md
```

## Future Improvements

- Deploy the application online
- Improve the user interface and mobile experience
- Add notifications for complaint updates
- Add more detailed complaint tracking and reporting

## Author

**Ayush Pratap Singh**

B.Tech – Computer Science and Engineering

GitHub: [@ayush967552543](https://github.com/ayush967552543)

---

This project is being developed as a practical way to learn and implement full-stack web development.
