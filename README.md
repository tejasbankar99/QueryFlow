# QueryFlow – AI-Assisted Intelligent Customer Support & Ticket Management System

QueryFlow is a full-stack customer support and ticket management platform featuring role-based workflows (Customer, Support Agent, Admin), SLA monitoring, file attachments, real-time Socket.IO updates, and AI-powered ticket intelligence (category/priority triage, summarization, and draft reply suggestions).

## Architecture of project

- **Frontend (`frontend/`)**: React 18 + TypeScript + Vite + Tailwind CSS + Socket.IO Client (`http://localhost:5173`)
- **Core Backend (`backend-springboot/`)**: Spring Boot 3.3.5 (Java 21), Spring Security + JWT, Spring Data JPA, MySQL (`http://localhost:8080`)
- **AI & Real-Time Service (`ai-realtime-service/`)**: Node.js + Express + Socket.IO (`http://localhost:5000`), supporting Gemini, OpenAI, and a built-in deterministic mock fallback
- **Database (`database/`)**: MySQL 8.0 schema (`schema.sql`) and seed data (`seed.sql`)
- **API Testing (`postman/`)**: Importable Postman collection (`QueryFlow_API.postman_collection.json`)

## Quick Start

### 1. Database (MySQL)
Ensure MySQL 8.0 is running on `localhost:3306`. Spring Boot automatically creates `queryflow_db` if missing (`createDatabaseIfNotExist=true`), or you can run:
```sql
SOURCE database/schema.sql;
SOURCE database/seed.sql;
```
Set `DB_USER` / `DB_PASSWORD` environment variables if your MySQL credentials differ from `root` / `root`.

### 2. AI & Real-Time Service (Node.js)
```bash
cd ai-realtime-service
cp .env.example .env
npm install
npm start
```
> By default `AI_PROVIDER=mock` works without external API keys. To use live AI, set `AI_PROVIDER=gemini` (with `GEMINI_API_KEY`) or `AI_PROVIDER=openai` (with `OPENAI_API_KEY`).

### 3. Core Backend (Spring Boot)
```bash
cd backend-springboot
./mvnw spring-boot:run
```
*(On Windows PowerShell, use `.\mvnw.cmd spring-boot:run`, or `mvn spring-boot:run` if Maven is installed.)*

### 4. Frontend (React + TypeScript)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Demo Accounts (Password: `password123`)
| Role | Email | Capabilities |
| :--- | :--- | :--- |
| **Customer** | `customer@queryflow.io` | Create tickets, upload attachments, reply to agents, track status |
| **Agent** | `agent1@queryflow.io` | Manage tickets, internal notes, review & apply AI suggestions |
| **Admin** | `admin@queryflow.io` | Full analytics dashboard, SLA policies, user role management |
