# Plan Deployment

Create a deployment plan for Twenty CRM to Vercel or Google Cloud Run.

## Context

This is a planning-only step. Read the repository source files to understand the deployment requirements. Key files to examine:
- `docker-compose*.yml` files
- `packages/twenty-server/` Docker configuration
- `packages/twenty-front/` Vite/build configuration
- `package.json` scripts
- CI/CD workflows in `.github/workflows/`
- Environment variables required by the app

## Deliverable

Write a `deployment-plan.md` file in the current directory containing:

1. **Architecture Summary**: How many services, what infrastructure (PostgreSQL, Redis)
2. **Vercel Deployment Plan**:
   - Frontend: Deploy `twenty-front` as a Vercel site
   - Backend: Deploy `twenty-server` as serverless or via Docker
   - Database: Neon/Supabase or managed PostgreSQL
   - Redis: Upstash Redis
   - Step-by-step deployment instructions
   - Environment variables needed
3. **Google Cloud Run Deployment Plan**:
   - Build Docker images for frontend and backend
   - Deploy containers to Cloud Run
   - Set up Cloud SQL (PostgreSQL) and Memorystore (Redis)
   - Domain and SSL configuration
   - Step-by-step deployment instructions
   - Cost estimates
4. **TODO Checklist**: Specific steps needed before deployment can proceed

**IMPORTANT: Do not deploy.** This is a planning step only. Write the plan file and then exit. Do not use AskUserQuestion. Do not deploy anything automatically.