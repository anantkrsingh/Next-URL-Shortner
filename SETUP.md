# URL Shortener Setup Guide

## Prerequisites
- Node.js 18+ 
- MongoDB (local or cloud)

## Setup Instructions

### 1. Environment Variables
Create a `.env` file in the root directory with:
```
DATABASE_URL="mongodb://localhost:27017/url-shortener"
```

For production with MongoDB Atlas:
```
DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/url-shortener?retryWrites=true&w=majority"
```

#### Contact and link-report notifications (Resend)

To receive notifications at `contact@tinyur.in`, verify a sending domain or
subdomain in [Resend](https://resend.com/docs/dashboard/domains/introduction),
then add these **server-only** variables to the deployed app's environment:

```dotenv
RESEND_API_KEY="re_your_sending_key"
RESEND_FROM_EMAIL="TinyUR <notifications@notify.tinyur.in>"
```

For the GitHub Actions deployment, add `RESEND_API_KEY` as a repository
Actions secret and `RESEND_FROM_EMAIL` as a repository Actions variable. For
a manual deployment, set both in the server environment or local `.env`.

Use a sender on the exact domain you verified. The sender is separate from the
recipient; keep the existing inbound mail routing for `contact@tinyur.in`.
Don't commit the API key or prefix it with `NEXT_PUBLIC_`. After restarting
or redeploying, submit a harmless test in both Contact and Report a link and
verify the messages arrive. They have distinct subjects, and Reply goes to the
address submitted with the form. No automatic replies are sent.

A notification outage does not discard new submissions. They are saved in the
`contacts` collection first. When a notification fails, server logs contain
the saved record ID for investigation (not the message itself).

### 2. Install Dependencies
```bash
npm install
# or
yarn install
```

### 3. Generate Prisma Client
```bash
npx prisma generate
```

### 4. Set Up Database Indexes

For a new database, run `npx prisma db push` first. For an existing database
with the `users_googleId_key` index, run the script below before pushing any
schema changes so Google IDs stay protected during the index replacement.

From the project root, with the intended TinyUR database configured in `.env`, run:

```bash
node --env-file=.env prisma/google-id-index.mjs
```

The script creates a unique partial index for string Google IDs, then removes
the legacy index. Email-only accounts can share a missing or null Google ID.
Run the script after schema pushes to ensure the MongoDB-managed index is present.

### 5. Run Development Server
```bash
npm run dev
# or
yarn dev
```

## Features
- ✅ URL shortening with unique 6-character codes
- ✅ Automatic redirection via middleware
- ✅ Click tracking
- ✅ Duplicate URL detection
- ✅ Modern, responsive UI
- ✅ MongoDB integration with Prisma

## API Endpoints
- `POST /api/shorten` - Create a short URL
- `GET /api/[shortCode]` - Redirect to original URL (also handled by middleware)

## How It Works
1. User enters a URL on the homepage
2. System generates a unique 6-character code
3. URL and code are stored in MongoDB
4. When someone visits the short URL, middleware redirects them to the original URL
5. Click count is automatically incremented
