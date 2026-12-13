# Event Ticket Booking System

A full-stack Event Ticket Booking System built using the MERN stack. Users can explore upcoming events, search events, book tickets and manage their bookings. Admins can create, update and manage events and available seats.

## Live Demo

- **Frontend:** https://event-ticket-booking-system-alpha-cyan.vercel.app/
- **Backend API:** https://event-ticket-booking-system-api-f91h.onrender.com
- **GitHub Repository:** https://github.com/sharmayush11/event-ticket-booking-system

## Features

### Authentication
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Role-based access control for users and admins.
- Email normalization and password validation.

### Event Management
- View upcoming events.
- Search events by name and category.
- Create new events (Admin only).
- Update event details (Admin only).
- Delete events (Admin only).
- Add available seats (Admin only).
- Prevent deletion of events with active bookings.

### Ticket Booking
- Book multiple tickets.
- Automatically update available seats.
- Validate ticket quantity and seat availability.
- Prevent booking for past events.
- Store booking price at the time of booking.

### Booking Management
- View personal bookings.
- Cancel bookings before the event starts.
- Restore available seats after cancellation.
- Prevent duplicate cancellations.
- Restrict users from cancelling other users' bookings.

### User Interface
- Responsive React frontend.
- Tailwind CSS styling.
- Clean and simple interface.
- Separate admin controls.

## Tech Stack

**Frontend**
- React.js
- Vite
- Tailwind CSS
- JavaScript
- HTML5
- CSS3

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcryptjs

**Testing**
- Jest
- Supertest

**Deployment**
- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas

## Project Structure

```text
event-ticket-booking-system/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── app.js
│   │   └── server.js
│   │
│   ├── tests/
│   ├── .gitignore
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── package.json
│   └── tailwind.config.js
│
├── prompts/
│   └── ChatGPT-Event-Ticket-Booking-System.md
│
├── screenshots/
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account or local MongoDB
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/sharmayush11/event-ticket-booking-system.git

cd event-ticket-booking-system
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
```

Start the backend development server:

```bash
npm run dev
```

The backend will run at:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend directory:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

The frontend will run at:

```text
http://localhost:5173
```

## API Endpoints

Base URL: `/api`

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a user |
| POST | `/auth/login` | Login user |

### Events

| Method | Endpoint | Description |
|---|---|---|
| GET | `/events` | Get upcoming events |
| GET | `/events/search` | Search events |
| POST | `/events` | Create event (Admin) |
| PUT | `/events/:id` | Update event (Admin) |
| DELETE | `/events/:id` | Delete event (Admin) |
| POST | `/events/:id/add-seats` | Add seats (Admin) |
| POST | `/events/:id/book` | Book tickets |

### Bookings

| Method | Endpoint | Description |
|---|---|---|
| GET | `/bookings/me` | Get logged-in user's bookings |
| POST | `/bookings/:id/cancel` | Cancel a booking |

Protected endpoints require a JWT token in the Authorization header:

```text
Authorization: Bearer <your_token>
```

## Testing

The backend test suite uses Jest and Supertest.

Run tests:

```bash
cd backend
npm test
```

### Test Results

- Test Suites: 8 passed
- Total Tests: 65 passed
- Failed Tests: 0

The tests cover authentication, authorization, event management, booking operations, booking cancellation and seat management.

## Screenshots

Project screenshots are available in the `screenshots/` directory.

### Login and Registration

![Login Page](screenshots/01-login.png)

### Upcoming Events

![Upcoming Events](screenshots/02-events.png)

### Admin Dashboard

![Admin Dashboard](screenshots/03-admin-dashboard.png)

### Event Management

![Event Management](screenshots/04-event-management.png)

### Ticket Booking

![Ticket Booking](screenshots/05-booking.png)

### My Bookings

![My Bookings](screenshots/06-my-bookings.png)

### Deployed Website

![Live Website](screenshots/08-live-website.png)

## AI Usage

AI tools were used during development for assistance with:

- Understanding requirements and planning the application.
- Debugging and resolving development issues.
- Improving backend validation and security.
- Writing and improving test cases.
- Frontend implementation and styling.
- Reviewing code and deployment troubleshooting.

AI assistance was used as a development aid. The implementation was tested locally, and the backend test suite passed successfully.

AI-related conversation records and supporting materials are maintained in the `prompts/` directory.

## Deployment

- Frontend deployed using Vercel.
- Backend deployed using Render.
- MongoDB Atlas used for cloud database hosting.

## Author

**Ayush Sharma**

B.Tech – Information Technology

GitHub: https://github.com/sharmayush11
