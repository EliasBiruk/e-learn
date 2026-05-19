# E-Learn: AI-Powered Website Builder

A modern, production-grade SaaS platform for building websites with AI. Think Webflow + Framer + Lovable combined.

## Features

- **AI Website Generation** — Describe your vision and watch AI create a stunning website
- **Visual Editor** — Drag-and-drop sections, inline editing, responsive breakpoints
- **One-Click Deploy** — Publish instantly with custom domain support
- **Team Collaboration** — Invite members, set permissions, real-time updates
- **Version History** — Track changes, rollback to any version
- **Stripe Billing** — Subscription plans, usage limits, billing portal
- **Admin Panel** — User management, analytics, feature flags, audit logs

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, TypeScript, TailwindCSS, shadcn/ui, Zustand, TanStack Query, Framer Motion |
| Backend | NestJS, TypeScript, Prisma ORM, PostgreSQL, Redis, JWT Auth, WebSockets |
| AI | OpenAI API with streaming, retry/fallback, token tracking, prompt versioning |
| Payments | Stripe subscriptions, webhooks, billing portal |
| Infrastructure | Docker, Docker Compose, Nginx, GitHub Actions CI/CD |

## Project Structure

```
e-learn/
├── apps/
│   ├── api/                  # NestJS backend
│   │   ├── prisma/           # Database schema & migrations
│   │   ├── src/
│   │   │   ├── common/       # Shared utilities, guards, filters
│   │   │   ├── modules/      # Feature modules (auth, projects, ai, etc.)
│   │   │   └── main.ts       # Application entry point
│   │   └── test/             # E2E tests
│   └── web/                  # Next.js frontend
│       ├── src/
│       │   ├── app/          # App Router pages
│       │   ├── components/   # UI components
│       │   ├── hooks/        # Custom hooks
│       │   ├── lib/          # Utilities, API client
│       │   ├── stores/       # Zustand stores
│       │   └── providers/    # React providers
│       └── e2e/              # Playwright tests
├── docker/                   # Dockerfiles
├── nginx/                    # Nginx configuration
├── .github/workflows/        # CI/CD pipelines
└── docker-compose.yml        # Docker Compose configuration
```

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 16+
- Redis 7+
- Docker & Docker Compose (optional)

### Quick Start with Docker

```bash
# Clone the repository
git clone https://github.com/EliasBiruk/e-learn.git
cd e-learn

# Copy environment variables
cp .env.example .env

# Start all services
docker-compose up -d

# Run database migrations
docker-compose exec api npx prisma migrate dev

# Seed the database
docker-compose exec api npm run db:seed
```

The app will be available at:
- Frontend: http://localhost:3000
- API: http://localhost:4000
- API Docs: http://localhost:4000/api/docs

### Manual Setup

```bash
# Install dependencies
npm install
cd apps/api && npm install
cd ../web && npm install

# Set up the database
cd apps/api
cp ../../.env.example .env
npx prisma generate
npx prisma migrate dev
npm run db:seed

# Start development servers
cd ../..
npm run dev
```

### Default Accounts (after seeding)

| Email | Password | Role |
|---|---|---|
| admin@elearn.com | admin123456 | Super Admin |
| user@elearn.com | user123456 | User |

## API Documentation

Swagger documentation is available at `http://localhost:4000/api/docs` when running the API.

## Environment Variables

See `.env.example` for all required environment variables.

## Testing

```bash
# Run API unit tests
cd apps/api && npm test

# Run API e2e tests
cd apps/api && npm run test:e2e

# Run frontend unit tests
cd apps/web && npm test

# Run Playwright e2e tests
cd apps/web && npm run test:e2e
```

## Deployment

### Production with Docker

```bash
# Build and start production containers
NODE_ENV=production docker-compose up -d --build

# Run migrations
docker-compose exec api npx prisma migrate deploy
```

### Environment Variables for Production

Set the following in your production environment:
- `DATABASE_URL` — PostgreSQL connection string
- `REDIS_URL` — Redis connection string
- `JWT_SECRET` — Strong random secret for JWT signing
- `JWT_REFRESH_SECRET` — Strong random secret for refresh tokens
- `OPENAI_API_KEY` — OpenAI API key
- `STRIPE_SECRET_KEY` — Stripe secret key
- `STRIPE_WEBHOOK_SECRET` — Stripe webhook signing secret
- `APP_URL` — Frontend URL
- `API_URL` — Backend API URL

## License

MIT
