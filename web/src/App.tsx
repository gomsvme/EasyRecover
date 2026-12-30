
import { useState } from "react";

const API = "http://localhost:3000/api";

type Lang = "en" | "ta";

const copy = {
  en: {
    title: "EasyRecover",
    sub: "A simpler way to recover your account",
    email: "Email address",
    request: "Send verification code",
    otp: "Six-digit verification code",
    verify: "Verify identity",
    password: "New password",
    reset: "Reset password",
    login: "Sign in",
    currentPassword: "Password",
    name: "Your name",
    support: "Contact support",
    message: "Describe the issue",
    status: "Check account status",
    demo: "Demo account: alice@example.com",
    tip: "Use at least 8 characters, including uppercase, lowercase and a number.",
    switch: "தமிழ்",
    recover: "Forgot your password?",
    back: "Back to sign in",
  },
  ta: {
    title: "EasyRecover",
    sub: "உங்கள் கணக்கை மீட்டெடுப்பதற்கான எளிய வழி",
    email: "மின்னஞ்சல் முகவரி",
    request: "சரிபார்ப்பு குறியீட்டைப் பெற",
    otp: "ஆறு இலக்க சரிபார்ப்பு குறியீடு",
    verify: "அடையாளத்தைச் சரிபார்க்க",
    password: "புதிய கடவுச்சொல்",
    reset: "கடவுச்சொல்லை மாற்று",
    login: "உள்நுழை",
    currentPassword: "கடவுச்சொல்",
    name: "உங்கள் பெயர்",
    support: "ஆதரவைத் தொடர்புகொள்ள",
    message: "பிரச்சினையை விவரிக்கவும்",
    status: "கணக்கு நிலையைப் பார்க்க",
    demo: "சோதனைக் கணக்கு: alice@example.com",
    tip: "குறைந்தது 8 எழுத்துகள், பெரிய மற்றும் சிறிய எழுத்துகள், எண் ஆகியவற்றைப் பயன்படுத்தவும்.",
    switch: "English",
    recover: "கடவுச்சொல்லை மறந்துவிட்டீர்களா?",
    back: "உள்நுழைவுக்குத் திரும்பு",
  },
};

export default function App() {
  const [lang, setLang] = useState<Lang>("en");
  const t = copy[lang];

  const [email, setEmail] = useState("alice@example.com");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [requestId, setRequestId] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"login" | "recovery">("login");
  const [loggedIn, setLoggedIn] = useState(false);

  async function call(path: string, body?: unknown) {
    setBusy(true);
    setNotice("");

    try {
      const response = await fetch(API + path, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      return data;
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Unable to connect to the server."
      );
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function login() {
    const data = await call("/auth/login", {
      email,
      password: currentPassword,
    });

    if (data) {
      setLoggedIn(true);
      setNotice(`Welcome, ${data.user.name}! Login successful.`);
    }
  }

  async function request() {
    const data = await call("/recovery/request", { email });

    if (data) {
      setRequestId(data.requestId || "");
      setOtp(data.demoOtp || "");
      setNotice(
        data.demoOtp
          ? `${data.message} Demo OTP: ${data.demoOtp}`
          : data.message
      );
    }
  }

  async function verify() {
    const data = await call("/recovery/verify", {
      email,
      requestId,
      otp,
    });

    if (data) setNotice(data.message);
  }

  async function reset() {
    const data = await call("/recovery/reset", {
      email,
      requestId,
      newPassword: password,
    });

    if (data) {
      setNotice(data.message);
      setPassword("");
      setOtp("");
      setRequestId("");
      setMode("login");
    }
  }

  async function status() {
    const data = await call(
      `/recovery/status/${encodeURIComponent(email)}`
    );

    if (data) setNotice(`Account status: ${data.status}`);
  }

  async function support() {
    const data = await call("/support", {
      name,
      email,
      message,
    });

    if (data) {
      setNotice(`${data.message} Ticket: ${data.ticketId}`);
      setMessage("");
    }
  }

  return (
    <main className="page">
      <header>
        <div className="brand">
          <span className="logo">E</span>
          <div>
            <h1>{t.title}</h1>
            <p>{t.sub}</p>
          </div>
        </div>

        <div>
          <button
            className="language"
            onClick={() => setLang(lang === "en" ? "ta" : "en")}
          >
            {t.switch}
          </button>

          {loggedIn && (
            <button
              className="language"
              onClick={() => {
                setLoggedIn(false);
                setCurrentPassword("");
                setNotice("You have been logged out.");
                setMode("login");
              }}
            >
              Logout
            </button>
          )}
        </div>
      </header>

      <section className="hero">
        <span className="eyebrow">ACCOUNT ACCESS ASSISTANT</span>
        <h2>Locked out? Let's get you back in.</h2>
        <p>Simple steps to securely recover access to your account.</p>
      </section>

      <section className="panel">
        {mode === "login" ? (
          <>
            <h2>Welcome back</h2>
            <p>Sign in to your account.</p>

            <label>{t.email}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />

            <label>{t.currentPassword}</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter your password"
            />

            <button disabled={busy} onClick={login}>
              {t.login}
            </button>

            <button
              className="link"
              onClick={() => {
                setMode("recovery");
                setNotice("");
              }}
            >
              {t.recover}
            </button>
          </>
        ) : (
          <>
            <h2>Recover your account</h2>
            <p>Follow these three steps to regain access.</p>

            <div className="step">
              <b>1</b>
              <div>
                <h3>Request a verification code</h3>
                <p>Enter your registered email address.</p>
              </div>
            </div>

            <label>{t.email}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />

            <button disabled={busy} onClick={request}>
              {t.request}
            </button>

            <div className="step">
              <b>2</b>
              <div>
                <h3>Verify your identity</h3>
                <p>Enter the six-digit demo verification code.</p>
              </div>
            </div>

            <label>{t.otp}</label>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
            />

            <button
              className="secondary"
              disabled={busy || !requestId || otp.length !== 6}
              onClick={verify}
            >
              {t.verify}
            </button>

            <div className="step">
              <b>3</b>
              <div>
                <h3>Create a new password</h3>
                <p>Choose a strong new password.</p>
              </div>
            </div>

            <label>{t.password}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password"
            />

            <small>{t.tip}</small>

            <button
              disabled={busy || !requestId || password.length < 8}
              onClick={reset}
            >
              {t.reset}
            </button>

            <button
              className="link"
              onClick={() => {
                setMode("login");
                setNotice("");
              }}
            >
              {t.back}
            </button>
          </>
        )}

        {notice && (
          <div className="notice" role="status">
            {notice}
          </div>
        )}

        <button className="link" onClick={status}>
          {t.status}
        </button>
      </section>

      <section className="support">
        <h3>{t.support}</h3>
        <p>Still need help? Contact our support team.</p>

        <label>{t.name}</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
        />

        <label>{t.message}</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us what happened"
        />

        <button
          className="secondary"
          disabled={busy || !name.trim() || !message.trim()}
          onClick={support}
        >
          Submit support request
        </button>
      </section>

      <footer>
        <p>{t.demo}</p>
        <p>
          EasyRecover is an educational demo. OTP codes are simulated
          and are not delivered through email or SMS.
        </p>
      </footer>
    </main>
  );
}
