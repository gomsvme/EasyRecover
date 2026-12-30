import request from "supertest";
import {
  beforeAll,
  beforeEach,
  afterAll,
  describe,
  expect,
  it,
} from "vitest";

let app: any;
let db: any;

beforeAll(async () => {
  process.env.DATABASE_FILE = ":memory:";

  const application = await import("../src/app");
  app = application.app;
  db = application.db;
});

beforeEach(() => {
  db.prepare(
    "UPDATE users SET failed_attempts=0, locked_until=NULL WHERE email=?"
  ).run("alice@example.com");
});

afterAll(() => {
  db?.close();
});

describe("EasyRecover API", () => {
  it("should return the API health status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "ok",
      service: "EasyRecover API",
    });
  });

  it("should allow login with valid credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "alice@example.com",
        password: "DemoPass123",
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Login successful.");
    expect(response.body.user.email).toBe("alice@example.com");
  });

  it("should reject an incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "alice@example.com",
        password: "WrongPassword123",
      });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(
      "Email or password is incorrect."
    );
  });

  it("should lock the account after three failed login attempts", async () => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      await request(app)
        .post("/api/auth/login")
        .send({
          email: "alice@example.com",
          password: "WrongPassword123",
        });
    }

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "alice@example.com",
        password: "DemoPass123",
      });

    expect(response.status).toBe(423);
    expect(response.body.locked).toBe(true);
    expect(response.body.message).toBe(
      "Account temporarily locked. Use account recovery."
    );
  });

  it("should handle recovery requests for unknown email addresses", async () => {
    const response = await request(app)
      .post("/api/recovery/request")
      .send({
        email: "unknown@example.com",
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(
      "If the account exists, recovery instructions have been prepared."
    );
    expect(response.body.demoOtp).toBeUndefined();
  });

  it("should complete OTP verification and password reset", async () => {
    const recovery = await request(app)
      .post("/api/recovery/request")
      .send({
        email: "alice@example.com",
      });

    expect(recovery.status).toBe(201);
    expect(recovery.body.requestId).toBeDefined();
    expect(recovery.body.demoOtp).toMatch(/^\d{6}$/);

    const verification = await request(app)
      .post("/api/recovery/verify")
      .send({
        email: "alice@example.com",
        requestId: recovery.body.requestId,
        otp: recovery.body.demoOtp,
      });

    expect(verification.status).toBe(200);
    expect(verification.body.message).toBe(
      "Identity verification successful. You can now reset your password."
    );

    const reset = await request(app)
      .post("/api/recovery/reset")
      .send({
        email: "alice@example.com",
        requestId: recovery.body.requestId,
        newPassword: "NewSecure2027",
      });

    expect(reset.status).toBe(200);
    expect(reset.body.message).toBe(
      "Password reset successfully. You can now sign in."
    );

    const login = await request(app)
      .post("/api/auth/login")
      .send({
        email: "alice@example.com",
        password: "NewSecure2027",
      });

    expect(login.status).toBe(200);
    expect(login.body.message).toBe("Login successful.");
  });
});

describe("Support and account status API", () => {
  it("should submit a valid support request", async () => {
    const response = await request(app)
      .post("/api/support")
      .send({
        name: "Alice Demo",
        email: "alice@example.com",
        message: "I need help recovering my account.",
      });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Support request submitted.");
    expect(response.body.ticketId).toBeDefined();
  });

  it("should reject an invalid support request", async () => {
    const response = await request(app)
      .post("/api/support")
      .send({
        name: "A",
        email: "invalid-email",
        message: "Help",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Please provide your name, valid email and a message."
    );
  });

  it("should return active status for the demo account", async () => {
    const response = await request(app)
      .get("/api/recovery/status/alice@example.com");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("active");
  });
});
