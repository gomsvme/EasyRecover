# EasyRecover – Senior-Friendly Account Recovery Platform

EasyRecover is a full-stack account recovery application designed to make password recovery easier for users who struggle with traditional account recovery processes.

It provides a guided recovery workflow with OTP verification, password reset, account lockout handling, account status checks, and support requests.

**EasyRecover is an educational portfolio prototype.** OTP delivery is simulated for demonstration purposes and is not connected to a real email or SMS provider.

## Key Features

- **Account login:** Authenticate using the demo account.
- **Account lockout:** Temporarily lock accounts after three unsuccessful login attempts.
- **Guided password recovery:** Request an OTP to recover account access.
- **OTP verification:** Verify the simulated recovery code.
- **Password reset:** Set a new password with validation.
- **Account status:** Check whether an account is active or locked.
- **Support requests:** Submit support tickets.
- **Recovery confirmation:** Handle YES/NO recovery confirmation responses.
- **Bilingual interface:** English and Tamil language options.
- **Developer SDK:** Reusable TypeScript client for interacting with the recovery API.
- **Automated testing:** Backend API tests and SDK tests using Vitest and Supertest.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite, better-sqlite3 |
| Password hashing | bcryptjs |
| Validation | Zod |
| SDK | TypeScript, Fetch API |
| Backend API testing | Vitest, Supertest |
| SDK testing | Vitest |

## Project Structure

```text
EasyRecover/
|
|-- server/
|   |-- src/
|   |   |-- app.ts
|   |   |-- index.ts
|   |
|   |-- tests/
|   |   |-- api.test.ts
|   |
|   |-- .env.example
|   |-- package.json
|   |-- package-lock.json
|   |-- tsconfig.json
|
|-- web/
|   |-- src/
|   |   |-- App.tsx
|   |   |-- main.tsx
|   |   |-- style.css
|   |-- package.json
|
|-- sdk/
|   |-- src/
|   |-- tests/
|   |   |-- client.test.ts
|   |-- package.json
|   |-- tsconfig.json
|
|-- README.md
```

## Requirements

- Node.js 22 LTS recommended
- npm
- Git
- A modern web browser

## Installation and Setup

Clone the repository:

```bash
git clone https://github.com/gomsvme/EasyRecover.git
cd EasyRecover
```

### 1. Start the Backend

```bash
cd server
npm install
```

Create the environment file:

```powershell
Copy-Item .env.example .env
```

Start the development server:

```bash
npm run dev
```

Backend URL:

`http://localhost:3000`

The SQLite database is initialized by the backend.

### 2. Start the Frontend

Open a separate terminal from the project root:

```bash
cd web
npm install
npm run dev
```

Frontend URL:

`http://localhost:5173`

### 3. Build the TypeScript SDK

Open another terminal from the project root:

```bash
cd sdk
npm install
npm run build
```

The compiled SDK files are generated in the `dist` directory.

## Demo Account and Recovery Workflow

Demo account:

- Email: `alice@example.com`
- Initial password: `DemoPass123`

The password can be changed through the recovery workflow.

Demo workflow:

1. Open the frontend.
2. Enter the demo account credentials.
3. Attempt login with incorrect credentials three times to demonstrate account lockout.
4. Select the password recovery option.
5. Request a recovery OTP.
6. Enter the simulated OTP and verify it.
7. Set a new password.
8. Log in using the updated password.
9. Submit a support request or check account status.

Password requirements:

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number

OTP expiration: 5 minutes.

**Note:** The demo OTP is returned by the API for demonstration purposes. It is not sent through email or SMS.

## API Endpoints

Base URL: `http://localhost:3000/api`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check API availability |
| POST | `/auth/login` | Authenticate a user |
| POST | `/recovery/request` | Request recovery OTP |
| POST | `/recovery/verify` | Verify recovery OTP |
| POST | `/recovery/reset` | Reset account password |
| GET | `/recovery/status/:email` | Check account recovery status |
| POST | `/support` | Submit a support request |
| POST | `/recovery/confirm` | Submit recovery confirmation |

## TypeScript SDK

EasyRecover includes a reusable TypeScript API client built with the Fetch API.

The SDK supports:

- Configurable API base URL
- Recovery request method
- OTP verification method
- Password reset method
- Account status retrieval
- HTTP error handling
- Network failure handling
- Invalid JSON response handling

Example usage:

```typescript
import { EasyRecoverClient } from "./sdk/src";

const client = new EasyRecoverClient({
  baseUrl: "http://localhost:3000/api"
});

// Request account recovery
const recovery = await client.requestRecovery({
  email: "alice@example.com"
});

console.log(recovery.message);

// Verify OTP
const verification = await client.verifyOTP({
  email: "alice@example.com",
  requestId: recovery.requestId!,
  otp: "123456"
});

console.log(verification.message);

// Reset password
const reset = await client.resetPassword({
  email: "alice@example.com",
  requestId: recovery.requestId!,
  newPassword: "NewPassword2027"
});

console.log(reset.message);

// Check account status
const status = await client.getRecoveryStatus(
  "alice@example.com"
);

console.log(status);
```

The OTP above is illustrative. Use the actual demo OTP returned by the local recovery request.

## Automated Testing

### Backend API Tests

The backend uses Vitest and Supertest to test API endpoints and recovery workflows.

Run backend tests:

```bash
cd server
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Build the backend:

```bash
npm run build
```

### SDK Tests

The SDK uses Vitest for automated testing.

Run SDK tests:

```bash
cd sdk
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Build the SDK:

```bash
npm run build
```

### Verified Test Results

| Component | Automated Tests | Result |
|---|---:|---|
| Backend API | 9 | Passed |
| TypeScript SDK | 7 | Passed |
| **Total** | **16** | **All passed** |

Frontend production build: Passed.

Dependency security audits:

- Backend: 0 vulnerabilities
- SDK: 0 vulnerabilities
- Frontend: 0 vulnerabilities

These results reflect the project dependencies and test runs at the time of verification.

## Security and Production Considerations

EasyRecover is a learning and portfolio project, not a production authentication service.

Current demonstration limitations:

- OTPs are simulated and exposed in the demo response/UI; they are not delivered through email or SMS.
- The frontend login state is demonstration-only and does not establish a secure server-side session.
- Production deployment requires secure authentication and session management.
- HTTPS and secure environment-secret management are required.
- Rate limiting, audit logging, and identity verification need production-level review.
- Security controls should be independently tested before real-world use.

## Project Objective

The objective of EasyRecover is to demonstrate practical full-stack development, REST API integration, TypeScript SDK design, automated testing, and user-friendly account recovery workflows.

The project also explores how accessible interfaces and clear recovery instructions can reduce friction for users who need help regaining access to their accounts.

---

## Project Summary

**Project:** EasyRecover  
**Type:** Full-Stack Development Portfolio Project  
**Focus:** TypeScript, REST APIs, SDK Development, Account Recovery, Automated Testing

**GitHub Repository:** https://github.com/gomsvme/EasyRecover