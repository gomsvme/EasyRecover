# EasyRecover â€“ Senior-Friendly Account Recovery Platform

EasyRecover is a full-stack account recovery application designed to make password recovery easier for users who struggle with traditional account recovery processes.

It provides a guided recovery workflow with OTP verification, password reset, account lockout handling, and support requests.

**EasyRecover is an educational portfolio prototype.** OTP delivery is simulated for demonstration purposes and is not connected to a real email or SMS provider.

## Key Features

- **Account login:** Authenticate using the demo account.
- **Account lockout:** Temporarily lock accounts after three unsuccessful login attempts.
- **Guided password recovery:** Request an OTP to recover account access.
- **OTP verification:** Verify the simulated recovery code.
- **Password reset:** Set a new password with validation.
- **Account status:** Check whether an account is active or locked.
- **Support requests:** Submit support tickets.
- **Bilingual interface:** English and Tamil language options.
- **Developer SDK:** Reusable TypeScript client for interacting with the recovery API.
- **Automated testing:** Vitest tests for SDK functionality and error handling.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite, better-sqlite3 |
| Password hashing | bcrypt |
| Validation | Zod |
| SDK | TypeScript, Fetch API |
| Testing | Vitest |

## Project Structure

```text
EasyRecover/
â”‚
â”œâ”€â”€ server/
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â””â”€â”€ index.ts
â”‚   â”œâ”€â”€ package.json
â”‚   â””â”€â”€ tsconfig.json
â”‚
â”œâ”€â”€ web/
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â”œâ”€â”€ App.tsx
â”‚   â”‚   â”œâ”€â”€ main.tsx
â”‚   â”‚   â””â”€â”€ style.css
â”‚   â””â”€â”€ package.json
â”‚
â”œâ”€â”€ sdk/
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â””â”€â”€ index.ts
â”‚   â”œâ”€â”€ tests/
â”‚   â”‚   â””â”€â”€ client.test.ts
â”‚   â”œâ”€â”€ package.json
â”‚   â””â”€â”€ tsconfig.json
â”‚
â””â”€â”€ README.md
```

## Requirements

- Node.js 22 LTS recommended
- npm
- Git
- A modern web browser

## Installation and Setup

Clone the repository:

```bash
git clone https://github.com/YOUR-USERNAME/EasyRecover.git
cd EasyRecover
```

### 1. Start the Backend

```bash
cd server
npm install
```

Create your environment file:

```powershell
Copy-Item .env.example .env
```

Start the development server:

```bash
npm run dev
```

Backend URL:

`http://localhost:3000`

### 2. Start the Frontend

Open a separate terminal:

```bash
cd web
npm install
npm run dev
```

Frontend URL:

`http://localhost:5173`

### 3. Build the TypeScript SDK

Open another terminal:

```bash
cd sdk
npm install
npm run build
```

The compiled SDK files are generated in the `dist` directory.

## Demo Account and Recovery Workflow

Demo account:

- Email: `alice@example.com`
- Password: Use the current demo password configured in your local application.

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

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check API availability |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/recovery/request` | Request recovery OTP |
| POST | `/api/recovery/verify` | Verify recovery OTP |
| POST | `/api/recovery/reset` | Reset account password |
| GET | `/api/recovery/status/:email` | Check account recovery status |
| POST | `/api/support` | Submit a support request |

## TypeScript SDK

EasyRecover includes a reusable TypeScript API client.

Example:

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

The SDK includes:
- Configurable API base URL
- Recovery request method
- OTP verification method
- Password reset method
- Account status retrieval
- HTTP error handling
- Network failure handling
- Invalid JSON response handling

## Testing

The SDK uses Vitest for automated testing.

Run tests:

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

Current SDK test coverage includes:

1. Successful recovery requests
2. Successful OTP verification
3. API error handling
4. Recovery status retrieval
5. Successful password reset
6. Network connection failures
7. Invalid JSON responses

**Current result: 7 automated tests passing.**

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

**Project:** EasyRecover
**Type:** Full-Stack Development Portfolio Project
**Focus:** TypeScript, REST APIs, SDK Development, Account Recovery, Automated Testing
