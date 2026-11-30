# LeadHunter AI

**Find potential clients. Discover opportunities. Turn leads into customers.**

LeadHunter AI is an AI-powered lead generation and management platform designed to help web developers and digital agencies find businesses that may need website development or improvement services.

The platform helps discover businesses, analyze their websites, identify potential opportunities, manage leads, and generate personalized outreach messages from one dashboard.

## Features

- **Business Discovery:** Find potential clients based on business categories and locations using supported business data providers.
- **Website Analysis:** Analyze business websites using Google PageSpeed Insights to identify performance and improvement opportunities.
- **AI Lead Scoring:** Evaluate potential leads and prioritize businesses based on their website condition and business opportunities.
- **AI Outreach Generator:** Generate personalized outreach messages for potential clients.
- **Lead Management (CRM):** Organize leads, track their status, and manage client information.
- **Email Verification:** Verify user email addresses during registration.
- **Dashboard:** View lead statistics, recent activity, and business opportunities.
- **Data Export:** Export eligible lead information in CSV, Excel, and JSON formats.

## Tech Stack

### Frontend
- React.js
- Vite
- JavaScript
- Tailwind CSS
- React Router
- Axios
- Lucide React
- Recharts

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- Bcrypt
- Nodemailer / Brevo

### APIs & AI
- Google Places API
- Google PageSpeed Insights API
- OpenRouter API
- AI-powered lead analysis and outreach generation

## Project Structure

```text
LeadHunter-AI/
│
├── client/                 # React frontend
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── layouts/
│       ├── services/
│       ├── hooks/
│       └── assets/
│
├── server/                 # Express backend
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── server.js
│
└── README.md
```

*The structure above is a suggested overview; adjust it to match the actual repository.*

## Getting Started

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd LeadHunter-AI
```

### 2. Install frontend dependencies

```bash
cd client
npm install
```

### 3. Install backend dependencies

Open another terminal:

```bash
cd server
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `server` directory.

```env
PORT=5000
NODE_ENV=development

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_jwt_secret

GOOGLE_PLACES_API_KEY=your_google_places_api_key
PAGESPEED_API_KEY=your_pagespeed_api_key

OPENROUTER_API_KEY=your_openrouter_api_key

BREVO_API_KEY=your_brevo_api_key
EMAIL_FROM="LeadHunter AI <your_verified_sender_email>"
```

Replace the example values with your actual credentials.

**Security:** Never commit your `.env` file or expose API keys, database passwords, or JWT secrets in your repository.

### 5. Run the application

Start the backend:

```bash
cd server
npm run dev
```

Start the frontend in another terminal:

```bash
cd client
npm run dev
```

Open the local URL displayed by Vite in your terminal.

## How It Works

1. Search for businesses using a location and business category.
2. Discover potential clients using supported data sources.
3. Analyze their websites and identify possible improvements.
4. Use AI to evaluate and prioritize business opportunities.
5. Generate personalized outreach messages.
6. Save and organize potential clients in the CRM.
7. Track leads and export eligible business information.

## Security & Responsible Data Usage

LeadHunter AI is designed to work with authorized APIs and permitted business data sources.

- Respect third-party API terms, licensing, and usage limits.
- Do not scrape Google Maps or bypass access restrictions.
- Follow applicable privacy and email marketing regulations.
- Protect API keys and user credentials.
- Validate URLs and prevent unsafe requests during website analysis.
- Export only data that the relevant source terms permit you to export.

## Project Status

LeadHunter AI is under active development. Features and integrations may change as the project evolves.

## Future Improvements

- Advanced lead filtering and search
- More business data provider integrations
- Improved AI opportunity scoring
- Outreach tracking and analytics
- CRM pipeline improvements
- More detailed website audit reports

## Author

**Muhammad Ishaque**

- GitHub: [@ishaqbusiness5666-sudo](https://github.com/ishaqbusiness5666-sudo)
- LinkedIn: [Muhammad Ishaque](https://www.linkedin.com/in/muhammad-ishaq03/)

---

If you find this project interesting, consider giving the repository a ⭐.

**Built with React, Node.js, MongoDB, and AI.**