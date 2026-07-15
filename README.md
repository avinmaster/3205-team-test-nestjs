# URL Checker

[![CI](https://github.com/avinmaster/3205-team-test-nestjs/actions/workflows/ci.yml/badge.svg)](https://github.com/avinmaster/3205-team-test-nestjs/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)
![NestJS](https://img.shields.io/badge/backend-NestJS-E0234E?logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/frontend-React-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)
![License](https://img.shields.io/badge/license-UNLICENSED-lightgrey)

Fullstack test assignment: a service that asynchronously checks a batch of URLs.
You submit a list of URLs, a job is created and processed in the background
(HTTP `HEAD` request per URL, limited concurrency, artificial delay), and the
frontend polls for progress until the job finishes or is cancelled.

- **Backend**: Node.js + TypeScript, NestJS, in-memory storage, Swagger docs
- **Frontend**: React + TypeScript, Redux Toolkit / RTK Query
- **Docker**: `Dockerfile` per app + a root `docker-compose.yml`

## Quick start (Docker)

```bash
docker compose up --build
```

- Frontend: http://localhost:8080
- Backend API: http://localhost:3000/api
- Swagger UI: http://localhost:3000/api/docs

## Quick start (local dev, without Docker)

Requires Node.js 18+.

```bash
# terminal 1
cd backend
npm install
npm run start:dev        # http://localhost:3000, Swagger at /api/docs

# terminal 2
cd frontend
npm install
npm run dev               # http://localhost:5173, proxies /api to :3000
```

## Running the tests

```bash
cd backend && npm test && npm run test:e2e
cd frontend && npm test
```

Backend tests never hit real external hosts: the e2e suite spins up a local
HTTP fixture server (and a deliberately-closed port for the "connection
refused" case) so results are deterministic and fast. Delay/timeout/concurrency
values are all overridable via env vars, which the test suite lowers so it
doesn't have to wait out the real 0-10s artificial delay.

## API

Full interactive documentation (request/response schemas, try-it-out) is
served by Swagger UI at **`/api/docs`** once the backend is running
(`/api/docs-json` for the raw OpenAPI document). Summary:

| Method | Path             | Description                                             |
| ------ | ---------------- | -------------------------------------------------------- |
| POST   | `/api/jobs`      | Create a job from `{ "urls": string[] }`, returns `jobId` |
| GET    | `/api/jobs`      | List jobs (most recent first) with summary stats          |
| GET    | `/api/jobs/:id`  | Full detail of a job, including per-URL results           |
| DELETE | `/api/jobs/:id`  | Cancel a job; URLs not yet started are marked `cancelled`  |

## Architecture

```
backend/src/jobs/
  jobs.controller.ts      REST endpoints + Swagger annotations
  jobs.service.ts          in-memory store + orchestration (concurrency, cancellation, status)
  url-checker.service.ts   the actual HEAD request + artificial delay (mocked out in unit tests)
  utils/concurrency-pool.ts  small dependency-free worker-pool (max N in flight)
  dto/, entities/          request validation, Swagger-annotated response shapes

frontend/src/
  api/jobsApi.ts            RTK Query endpoints (the only place that knows the HTTP contract)
  hooks/useActiveJob.ts      polls GET /api/jobs/:id, stops automatically once terminal
  store/                     Redux store: RTK Query cache + a tiny `ui` slice (active job id)
  components/                JobForm, JobList, JobDetails, StatusBadge, ProgressBar
```

**Why RTK Query for the API layer**: it happens to fit two of the trickiest
frontend requirements almost exactly. It caches by the query argument
(`jobId`), so switching the active job automatically unsubscribes the previous
job's polling and a late response for the old id can never clobber the
currently-displayed job's state — no manual "ignore stale response" bookkeeping
needed. `useActiveJob` layers on top of `useGetJobQuery` to stop the interval
once the job reaches a terminal status.

## Design decisions / assumptions

The spec leaves a few details open to interpretation; here's what was chosen
and why, in case reviewers expect something different:

- **`success` vs `error` (per URL)** describes whether the *check itself*
  completed (regardless of the HTTP status returned — a `404` is a successful
  check that happened to find a missing page) vs. the check failing outright
  (DNS failure, connection refused, timeout). The returned HTTP status is
  reported separately in `httpStatus`.
- **`completed` vs `failed` (per job)**: a job is `failed` only if *every*
  URL ended in `error`; if at least one URL got a result (success or even a
  4xx/5xx `httpStatus`), the job is `completed`. This mirrors "did the job
  produce any usable result" rather than "did every single URL succeed".
- **Cancellation** stops URLs that haven't started yet (flips them straight to
  `cancelled`) but lets any in-flight `HEAD` request finish naturally rather
  than aborting it mid-flight, per "прекращает обработку не начатых URL".
- **Concurrency** is capped per-job (default 5, configurable via
  `MAX_CONCURRENT_CHECKS_PER_JOB`); multiple jobs can run fully in parallel
  since each has its own worker pool.
- **Storage** is in-memory (`Map`) as explicitly allowed by the spec — state
  resets on backend restart.

## Environment variables (backend)

See [`backend/.env.example`](backend/.env.example). All have sane defaults if
unset; the artificial per-URL delay defaults to the spec's 0-10s range.
