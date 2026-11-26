# ISE_Project_Students_Notes_App# Student Notes and Deadline Management Application

A student-focused application for managing notes, folders, academic deadlines,
and Google Classroom assignments.

## Technology Stack

- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express + TypeScript
- Database: PostgreSQL
- ORM: Prisma
- File Storage: Amazon S3
- Version Control: Git + GitHub
- Testing: Vitest + Playwright

## Project Structure

- frontend/ — React application
- backend/ — Express API
- database/ — Database-related resources
- docs/ — PRD, architecture, and ADRs

## Local Setup

1. Install Node.js LTS and Docker Desktop.
2. Clone the repository.
3. Run `npm install` from the repository root.
4. Copy `.env.example` to `.env` and configure local values.
5. Start PostgreSQL using `docker compose up -d`.
6. Start the application using `npm run dev` once frontend and backend are configured.

## Team Workflow

- Work on separate feature branches.
- Submit changes through pull requests.
- Review changes before merging into main.
- Commit database migrations and keep architecture documentation updated.
- Never commit `.env` files or credentials.