
import { describe, it, expect, vi, afterEach } from "vitest";
import { EasyRecoverClient } from "../src/index";

describe("EasyRecoverClient", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("requests account recovery successfully", async () => {
    const mockResponse = {
      message: "Recovery request created",
      requestId: "test-request-123",
      demoOtp: "123456",
      expiresInSeconds: 300
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockResponse
      })
    );

    const client = new EasyRecoverClient();

    const result = await client.requestRecovery({
      email: "alice@example.com"
    });

    expect(result.requestId).toBe("test-request-123");
    expect(result.demoOtp).toBe("123456");
  });

  it("verifies an OTP successfully", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ message: "OTP verified" })
      })
    );

    const client = new EasyRecoverClient();

    const result = await client.verifyOTP({
      email: "alice@example.com",
      requestId: "test-request-123",
      otp: "123456"
    });

    expect(result.message).toBe("OTP verified");
  });

  it("throws an error when the API rejects a request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ message: "Invalid OTP" })
      })
    );

    const client = new EasyRecoverClient();

    await expect(
      client.verifyOTP({
        email: "alice@example.com",
        requestId: "test-request-123",
        otp: "000000"
      })
    ).rejects.toThrow("Invalid OTP");
  });

  it("gets recovery status successfully", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ status: "active", lockedUntil: null })
      })
    );

    const client = new EasyRecoverClient();

    const result = await client.getRecoveryStatus("alice@example.com");

    expect(result.status).toBe("active");
    expect(result.lockedUntil).toBeNull();
  });
});

  it("resets the password successfully", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ message: "Password reset successfully" })
      })
    );

    const client = new EasyRecoverClient();

    const result = await client.resetPassword({
      email: "alice@example.com",
      requestId: "test-request-123",
      newPassword: "NewPassword2027"
    });

    expect(result.message).toBe("Password reset successfully");
});


  it("handles network connection failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch"))
    );

    const client = new EasyRecoverClient();

    await expect(
      client.requestRecovery({
        email: "alice@example.com"
      })
    ).rejects.toThrow("Unable to connect to EasyRecover API");
  });

  it("handles invalid JSON responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => {
          throw new Error("Invalid JSON");
        }
      })
    );

    const client = new EasyRecoverClient();

    await expect(
      client.requestRecovery({
        email: "alice@example.com"
      })
    ).rejects.toThrow("Invalid or empty API response");
  });
