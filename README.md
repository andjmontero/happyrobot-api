# HappyRobot API

Backend API for the HappyRobot Inbound Carrier Sales automation system. Built with Node.js, TypeScript, Prisma, and PostgreSQL (Supabase). Deployed on Google Cloud Run.

## Overview

This API powers an AI-driven inbound carrier sales agent. It handles:

- Carrier vetting via FMCSA API
- Load search and matching
- Call data extraction and storage
- Call outcome and sentiment classification
- Metrics aggregation for the dashboard

## Live Deployment

```
https://happyrobot-api-600439569960.us-central1.run.app
```

All endpoints require an `x-api-key` header for authentication.

## Environment Variables

Create a `.env` file in the root with the following:

```dotenv
DATABASE_URL=postgresql://...        # Supabase PostgreSQL connection string
API_KEY=                             # Secret key for authenticating API requests
FMCSA_API_KEY=                       # FMCSA API key for carrier vetting
```

## Running Locally with Docker

### Prerequisites

- Docker installed and running

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/andjmontero/happyrobot-api.git
cd happyrobot-api

# 2. Create your .env file
cp .env.example .env
# Fill in the values in .env

# 3. Build the Docker image
docker build -t happyrobot-api .

# 4. Run the container
docker run -p 8080:8080 --env-file .env happyrobot-api
```

The API will be available at `http://localhost:8080`.

## Running Locally without Docker

### Prerequisites

- Node.js 18+
- npm

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma client
npx prisma generate

# 3. Run database migrations
npx prisma migrate deploy

# 4. Start the development server
npm run dev
```

## Deploying to Google Cloud Run

### Prerequisites

- [Google Cloud SDK](https://cloud.google.com/sdk/docs/install) installed
- Docker installed
- Access to the GCP project

### Steps

```bash
# 1. Authenticate with GCP
gcloud auth login
gcloud config set project YOUR_PROJECT_ID

# 2. Build and push the image to Google Container Registry
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/happyrobot-api

# 3. Deploy to Cloud Run
gcloud run deploy happyrobot-api \
  --image gcr.io/YOUR_PROJECT_ID/happyrobot-api \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars DATABASE_URL=your_db_url,API_KEY=your_api_key,FMCSA_API_KEY=your_fmcsa_key
```

## API Endpoints

| Method | Endpoint   | Description                |
| ------ | ---------- | -------------------------- |
| GET    | `/loads`   | Search available loads     |
| GET    | `/carrier` | Verify carrier via FMCSA   |
| POST   | `/calls`   | Save call data and outcome |
| GET    | `/metrics` | Retrieve dashboard metrics |

## Tech Stack

- **Runtime:** Node.js + TypeScript
- **ORM:** Prisma
- **Database:** PostgreSQL (Supabase)
- **Containerization:** Docker
- **Cloud:** Google Cloud Run
