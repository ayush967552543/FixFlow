# FixFlow

FixFlow is a community complaint management platform that helps citizens
report local issues and allows administrators to assign complaints to
workers for resolution.

## Features

### Citizen
- Register and log in
- Submit complaints
- Upload complaint images
- Track complaint status

### Admin
- View all complaints
- Create field worker accounts
- Assign complaints to workers
- Monitor complaint progress

### Worker
- View assigned complaints
- Update complaint status
- Mark complaints as resolved

## Technology Stack

### Frontend
- React
- Vite
- CSS

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- Multer

## Project Structure

fixflow/
├── client/
│   ├── public/
│   └── src/
└── server/
    ├── models/
    ├── routes/
    └── uploads/

## Run Locally

### 1. Start MongoDB

Make sure MongoDB is running.

### 2. Start the backend

```bash
cd server
npm install
node server.js