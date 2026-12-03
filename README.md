# ShelfStack

ShelfStack is a full-stack library management application. Readers can explore the catalog and manage their library activity through a React web app, while library staff can manage books, loans, reservations, and members. The project contains a Spring Boot REST API and a separate Vite frontend.

**GitHub:** [CodeWithMoaz](https://github.com/CodeWithMoaz)

## Features

### Reader experience

- Browse, search, and view books and genres.
- Create an account, sign in, reset a forgotten password, and manage a profile.
- View a dashboard with loan and reservation activity.
- Track loans and manage reservations, fines, and a personal wishlist.
- Browse subscription plans and manage a subscription.
- Switch the interface color mode.

### Library administration

- View an administration dashboard and catalog statistics.
- Create and edit books and genres; deactivate or permanently delete books.
- Search and manage loans, check books in, renew loans, and process reservations.
- View and manage users and overdue fines.
- Manage subscription plans and subscriptions.

### Backend services

- REST API built with Spring Boot, Spring MVC, Spring Data JPA, and MySQL.
- Stateless authentication using JWT and role-based access for readers and administrators.
- Email support for password-reset flows.
- Razorpay integration for paid subscription payments.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Material UI, Tailwind CSS |
| Backend | Java 17, Spring Boot, Spring Security, Spring Data JPA, Maven |
| Database | MySQL |
| Authentication | JWT |
| Payments | Razorpay |

## Project structure

```text
Library Management System/
├── README.md
├── ShelfStack/                  # Spring Boot backend
│   ├── src/main/java/           # API, security, services, entities
│   ├── src/main/resources/      # Backend configuration
│   ├── src/test/java/           # Backend tests
│   ├── mvnw
│   └── pom.xml
└── frontend/
    └── shelfstack-frontend/     # React/Vite frontend
        ├── src/
        ├── public/
        └── package.json
```

## Prerequisites

- Java 17
- MySQL
- Node.js and pnpm

## Run locally

### 1. Configure MySQL and the backend

Create a MySQL database named `shelfstack`. The backend is configured to connect to MySQL on port `3305` and run on port `5000`.

Before starting the backend, set the database, SMTP, and JWT secret variables in your local terminal. `JWT_SECRET` must contain at least 32 bytes; generate a new random value for your installation. Never commit these values. The application uses Hibernate's `update` mode to create or update its tables.

```powershell
$env:MYSQL_HOST = "localhost"
$env:MYSQL_PORT = "3305"
$env:MYSQL_DATABASE = "shelfstack"
$env:MYSQL_USER = "root"
$env:MYSQL_PASSWORD = "<your-local-mysql-password>"
$env:MAIL_USERNAME = "<your-smtp-username>"
$env:MAIL_PASSWORD = "<your-smtp-app-password>"
$env:JWT_SECRET = "<your-random-secret-at-least-32-bytes>"
```

From the project directory, start the backend:

```powershell
cd ShelfStack
.\mvnw.cmd spring-boot:run
```

The API will be available at `http://localhost:5000`.

Razorpay credentials are optional for browsing and basic local development. To test paid subscription checkout, set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in the backend process environment. The payment callback frontend base URL can be set with `FRONTEND_BASE_URL` (defaults to `http://localhost:5173`).

### 2. Start the frontend

In a second terminal:

```powershell
cd frontend\shelfstack-frontend
pnpm install
pnpm run dev
```

Vite serves the frontend at `http://localhost:5173`. By default, the frontend sends API requests to `http://localhost:5000`. To use another backend URL, set `VITE_API_URL` in a local `.env.local` file in `frontend/shelfstack-frontend`, for example:

```dotenv
VITE_API_URL=http://localhost:5000
```

## Main frontend routes

| Route | Purpose |
| --- | --- |
| `/` | Public home page |
| `/login`, `/register` | Authentication |
| `/books`, `/books/:bookId` | Catalog and book details |
| `/dashboard` | Reader dashboard |
| `/my-loans`, `/my-reservations`, `/my-fines` | Reader library activity |
| `/subscriptions` | Subscription plans and membership |
| `/wishlist`, `/profile`, `/settings` | Reader account features |
| `/admin/dashboard` | Administration overview |
| `/admin/books`, `/admin/loans`, `/admin/reservations`, `/admin/users` | Library administration |

Reader and admin routes require sign-in; admin routes require an administrator account.

## API overview

The backend currently defines **68 active HTTP endpoint mappings** across 14 controller classes. This count excludes one commented-out mapping. It includes the public `GET /` welcome route as well as API routes under `/api` and authentication routes under `/auth`.

| Resource group | Base path(s) | Endpoint mappings |
| --- | --- | ---: |
| Authentication | `/auth` | 4 |
| Books (including admin book routes) | `/api/books`, `/api/admin/books` | 10 |
| Genres | `/api/genres` | 9 |
| Loans | `/api/book-loans` | 7 |
| Reservations | `/api/reservations` | 7 |
| Reviews | `/api/reviews` | 4 |
| Fines | `/api/fines` | 6 |
| Users | `/api/users` | 5 |
| Wishlist | `/api/wishlist` | 3 |
| Subscriptions | `/api/subscriptions` | 6 |
| Subscription plans | `/api/subscription-plans` | 4 |
| Payments | `/api/payments` | 2 |
| Welcome | `/` | 1 |
| **Total** |  | **68** |

Endpoints are protected according to the user's role. The frontend stores the JWT session and sends it as a bearer token for authenticated API requests.

## Tests

Run the backend tests from `ShelfStack`:

```powershell
.\mvnw.cmd test
```

The frontend package provides build and lint scripts:

```powershell
cd frontend\shelfstack-frontend
pnpm run build
pnpm run lint
```

## Before publishing to GitHub

**Do not push secrets to a public repository.** Backend credentials and the JWT signing key must be supplied through local environment variables, not committed to source. Rotate credentials and signing keys that have already been exposed. Also check the complete files you plan to upload for secrets and generated files before pushing.

Third-party book-cover artwork is excluded from this repository. The frontend uses a generic placeholder when a book has no cover URL. Only add cover images you created or have permission to redistribute.

Once secrets have been removed, create a repository under [CodeWithMoaz](https://github.com/CodeWithMoaz), then push this project directory as the repository root so this README appears on the repository front page.