
export interface EasyRecoverOptions {
  baseUrl?: string;
}

export interface RecoveryRequest {
  email: string;
}

export interface RecoveryRequestResult {
  message: string;
  requestId?: string;
  demoOtp?: string;
  expiresInSeconds?: number;
  notice?: string;
}

export interface VerifyOTPInput {
  email: string;
  requestId: string;
  otp: string;
}

export interface ResetPasswordInput {
  email: string;
  requestId: string;
  newPassword: string;
}

export interface ApiMessage {
  message: string;
}

export interface RecoveryStatus {
  status: string;
  lockedUntil?: number | null;
}

export class EasyRecoverClient {
  private readonly baseUrl: string;

  constructor(options: EasyRecoverOptions = {}) {
    this.baseUrl = (
      options.baseUrl || "http://localhost:3000/api"
    ).replace(/\/+$/, "");
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    let response: Response;

    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...options.headers
        }
      });
    } catch {
      throw new Error(
        "Unable to connect to EasyRecover API. Check your network or server."
      );
    }

    let data: unknown;

    try {
      data = await response.json();
    } catch {
      throw new Error(
        `Invalid or empty API response (${response.status})`
      );
    }

    if (!response.ok) {
      const message =
        typeof data === "object" &&
        data !== null &&
        "message" in data &&
        typeof data.message === "string"
          ? data.message
          : `Request failed (${response.status})`;

      throw new Error(message);
    }

    return data as T;
  }

  private post<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "POST",
      body: JSON.stringify(body)
    });
  }

  requestRecovery(
    input: RecoveryRequest
  ): Promise<RecoveryRequestResult> {
    return this.post("/recovery/request", input);
  }

  verifyOTP(input: VerifyOTPInput): Promise<ApiMessage> {
    return this.post("/recovery/verify", input);
  }

  resetPassword(input: ResetPasswordInput): Promise<ApiMessage> {
    return this.post("/recovery/reset", input);
  }

  getRecoveryStatus(email: string): Promise<RecoveryStatus> {
    return this.request(
      `/recovery/status/${encodeURIComponent(email)}`
    );
  }
}
