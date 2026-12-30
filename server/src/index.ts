import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import Database from "better-sqlite3";
import { randomInt, randomUUID } from "crypto";
import { z } from "zod";

dotenv.config();
const app = express();
const PORT = Number(process.env.PORT || 3000);
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

const db = new Database("easyrecover.sqlite");
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT NOT NULL,
 email TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL,
 failed_attempts INTEGER NOT NULL DEFAULT 0,
 locked_until INTEGER
);
CREATE TABLE IF NOT EXISTS recovery_requests (
 id TEXT PRIMARY KEY,
 user_id INTEGER NOT NULL,
 otp_hash TEXT NOT NULL,
 expires_at INTEGER NOT NULL,
 verified INTEGER NOT NULL DEFAULT 0,
 used INTEGER NOT NULL DEFAULT 0,
 created_at INTEGER NOT NULL,
 FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS support_requests (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT NOT NULL,
 email TEXT NOT NULL,
 message TEXT NOT NULL,
 created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS bank_alerts (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 recovery_id TEXT NOT NULL,
 user_id INTEGER NOT NULL,
 alert_type TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending',
 created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS recovery_verifications (
 recovery_id TEXT PRIMARY KEY,
 call_confirmed INTEGER NOT NULL DEFAULT 0,
 verification_question TEXT,
 answer_hash TEXT,
 answer_verified INTEGER NOT NULL DEFAULT 0,
 voice_attempts INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'pending',
 updated_at INTEGER NOT NULL,
 FOREIGN KEY(recovery_id) REFERENCES recovery_requests(id)
);
`);

// Add security question fields for existing users.
const userColumns = db.prepare("PRAGMA table_info(users)").all() as {name:string}[];

if (!userColumns.some(column => column.name === "security_question")) {
 db.exec("ALTER TABLE users ADD COLUMN security_question TEXT");
}

if (!userColumns.some(column => column.name === "security_answer_hash")) {
 db.exec("ALTER TABLE users ADD COLUMN security_answer_hash TEXT");
}

const count = db.prepare("SELECT COUNT(*) AS count FROM users").get() as {count:number};
if (count.count === 0) {
  const hash = bcrypt.hashSync("DemoPass123", 10);
  db.prepare("INSERT INTO users (name,email,password_hash) VALUES (?,?,?)")
    .run("Alice Demo", "alice@example.com", hash);
}


type User = {id:number;name:string;email:string;password_hash:string;failed_attempts:number;locked_until:number|null};
const findUser = db.prepare("SELECT * FROM users WHERE email = ?");
const alice = findUser.get("alice@example.com") as User | undefined;

if (alice) {
  const securityHash = bcrypt.hashSync("alexi".trim().toLowerCase(), 10);

  db.prepare(`
    UPDATE users
    SET security_question = ?, security_answer_hash = ?
    WHERE id = ? AND security_answer_hash IS NULL
  `).run("What is your nickname?", securityHash, alice.id);
}

const requestSchema = z.object({ email: z.string().email() });
const verifySchema = z.object({ email: z.string().email(), requestId: z.string().uuid(), otp: z.string().regex(/^\d{6}$/) });
const resetSchema = z.object({ email: z.string().email(), requestId: z.string().uuid(), newPassword: z.string().min(8) });
const supportSchema = z.object({name:z.string().min(2),email:z.string().email(),message:z.string().min(5)});

function passwordIsStrong(value:string) {
 return value.length >= 8 && /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value);
}
function safeUser(user:User) {
 return {id:user.id,name:user.name,email:user.email,locked:!!user.locked_until && user.locked_until>Date.now()};
}

app.get("/api/health", (_req,res)=>res.json({status:"ok",service:"EasyRecover API"}));

app.post("/api/auth/login", async (req:Request,res:Response)=>{
 const parsed=requestSchema.extend({password:z.string().min(1)}).safeParse(req.body);
 if(!parsed.success) return res.status(400).json({message:"Enter a valid email and password."});
 const user=findUser.get(parsed.data.email) as User|undefined;
 if(!user) return res.status(401).json({message:"Email or password is incorrect."});
 if(user.locked_until && user.locked_until>Date.now())
   return res.status(423).json({message:"Account temporarily locked. Use account recovery.",locked:true});
 const valid=await bcrypt.compare(parsed.data.password,user.password_hash);
 if(!valid) {
   const attempts=user.failed_attempts+1;
   const lockedUntil=attempts>=3?Date.now()+15*60*1000:null;
   db.prepare("UPDATE users SET failed_attempts=?,locked_until=? WHERE id=?").run(lockedUntil?0:attempts,lockedUntil,user.id);
   return res.status(401).json({message:lockedUntil?"Too many failed attempts. Account locked for 15 minutes.":"Email or password is incorrect.",locked:!!lockedUntil});
 }
 db.prepare("UPDATE users SET failed_attempts=0,locked_until=NULL WHERE id=?").run(user.id);
 return res.json({message:"Login successful.",user:safeUser(user)});
});

app.post("/api/recovery/request", async (req:Request,res:Response)=>{
 const parsed=requestSchema.safeParse(req.body);
 if(!parsed.success) return res.status(400).json({message:"Enter a valid email address."});
 const user=findUser.get(parsed.data.email) as User|undefined;
 // Avoid account enumeration: same outward message for unknown addresses.
 if(!user) return res.json({message:"If the account exists, recovery instructions have been prepared."});
 const recent=db.prepare("SELECT COUNT(*) AS count FROM recovery_requests WHERE user_id=? AND created_at>?")
  .get(user.id,Date.now()-15*60*1000) as {count:number};
 if(recent.count>=5) return res.status(429).json({message:"Too many recovery requests. Please try again later."});
 const otp=String(randomInt(100000,1000000));
 const requestId=randomUUID();
 const otpHash=await bcrypt.hash(otp,10);
 db.prepare("INSERT INTO recovery_requests (id,user_id,otp_hash,expires_at,created_at) VALUES (?,?,?,?,?)")
  .run(requestId,user.id,otpHash,Date.now()+5*60*1000,Date.now());
 // Record a bank alert for the recovery request.
db.prepare(`
 INSERT INTO bank_alerts (recovery_id,user_id,alert_type,status,created_at)
 VALUES (?,?,?,?,?)
`).run(requestId,user.id,"password_recovery_requested","pending",Date.now());

// Create a verification record for this recovery request.
db.prepare(`
 INSERT INTO recovery_verifications (recovery_id,updated_at)
 VALUES (?,?)
`).run(requestId,Date.now());
 return res.status(201).json({
  message:"A one-time code has been generated for this demo.",
  requestId, demoOtp:otp, expiresInSeconds:300,
  notice:"Demo only: in production this code must be delivered through a verified email/SMS provider."
 });
});

app.post("/api/recovery/verify", async (req:Request,res:Response)=>{
 const parsed=verifySchema.safeParse(req.body);
 if(!parsed.success) return res.status(400).json({message:"Enter the six-digit code and try again."});
 const user=findUser.get(parsed.data.email) as User|undefined;
 if(!user) return res.status(400).json({message:"Recovery request is invalid or expired."});
 const record=db.prepare("SELECT * FROM recovery_requests WHERE id=? AND user_id=?").get(parsed.data.requestId,user.id) as any;
 if(!record || record.used || record.expires_at<Date.now()) return res.status(400).json({message:"Recovery request is invalid or expired."});
 if(!(await bcrypt.compare(parsed.data.otp,record.otp_hash))) return res.status(400).json({message:"Incorrect verification code."});
 db.prepare("UPDATE recovery_requests SET verified=1 WHERE id=?").run(record.id);
 return res.json({message:"Identity verification successful. You can now reset your password."});
});

app.post("/api/recovery/confirm", (req:Request,res:Response)=>{
 const schema = z.object({
  email: z.string().email(),
  requestId: z.string().uuid(),
  answer: z.enum(["YES","NO"])
 });

 const parsed = schema.safeParse(req.body);

 if(!parsed.success) {
  return res.status(400).json({message:"Provide a valid confirmation response."});
 }

 const user = findUser.get(parsed.data.email) as User|undefined;

 if(!user) {
  return res.status(400).json({message:"Recovery request is invalid or expired."});
 }

 const record = db.prepare(
  "SELECT * FROM recovery_requests WHERE id=? AND user_id=?"
 ).get(parsed.data.requestId,user.id) as any;

 if(!record || record.used || record.expires_at<Date.now()) {
  return res.status(400).json({message:"Recovery request is invalid or expired."});
 }

 if(parsed.data.answer === "NO") {
  db.prepare(`
   UPDATE recovery_verifications
   SET status='denied', updated_at=?
   WHERE recovery_id=?
  `).run(Date.now(),record.id);

  db.prepare(`
   UPDATE bank_alerts
   SET status='flagged'
   WHERE recovery_id=?
  `).run(record.id);

  return res.json({
   message:"Recovery stopped. The request has been flagged for bank review.",
   status:"denied"
  });
 }

 db.prepare(`
  UPDATE recovery_verifications
  SET call_confirmed=1, status='confirmed', updated_at=?
  WHERE recovery_id=?
 `).run(Date.now(),record.id);

 db.prepare(`
  UPDATE bank_alerts
  SET status='confirmed'
  WHERE recovery_id=?
 `).run(record.id);

 return res.json({
  message:"Confirmation received. Continue with identity verification.",
  status:"confirmed"
 });
});

app.post("/api/recovery/reset", async (req:Request,res:Response)=>{
 const parsed=resetSchema.safeParse(req.body);
 if(!parsed.success) return res.status(400).json({message:"Provide a valid email, recovery request and password."});
 if(!passwordIsStrong(parsed.data.newPassword))
  return res.status(400).json({message:"Password must contain at least 8 characters, an uppercase letter, a lowercase letter and a number."});
 const user=findUser.get(parsed.data.email) as User|undefined;
 if(!user) return res.status(400).json({message:"Recovery request is invalid or expired."});
 const record=db.prepare("SELECT * FROM recovery_requests WHERE id=? AND user_id=?").get(parsed.data.requestId,user.id) as any;
 if(!record || !record.verified || record.used || record.expires_at<Date.now())
  return res.status(400).json({message:"Verify your code before resetting the password."});
 const hash=await bcrypt.hash(parsed.data.newPassword,12);
 const update=db.transaction(()=>{
  db.prepare("UPDATE users SET password_hash=?,failed_attempts=0,locked_until=NULL WHERE id=?").run(hash,user.id);
  db.prepare("UPDATE recovery_requests SET used=1 WHERE id=?").run(record.id);
 });
 update();
 return res.json({message:"Password reset successfully. You can now sign in."});
});

app.get("/api/recovery/status/:email", (req,res)=>{
 const email=String(req.params.email);
 if(!z.string().email().safeParse(email).success) return res.status(400).json({message:"Invalid email address."});
 const user=findUser.get(email) as User|undefined;
 if(!user) return res.json({status:"not_found",message:"No account status is available."});
 const locked=!!user.locked_until && user.locked_until>Date.now();
 return res.json({status:locked?"locked":"active",lockedUntil:user.locked_until});
});

app.post("/api/support",(req,res)=>{
 const parsed=supportSchema.safeParse(req.body);
 if(!parsed.success) return res.status(400).json({message:"Please provide your name, valid email and a message."});
 const result=db.prepare("INSERT INTO support_requests (name,email,message,created_at) VALUES (?,?,?,?)")
  .run(parsed.data.name,parsed.data.email,parsed.data.message,Date.now());
 return res.status(201).json({message:"Support request submitted.",ticketId:result.lastInsertRowid});
});

app.use((err:Error,_req:Request,res:Response,_next:NextFunction)=>{
 console.error(err);
 res.status(500).json({message:"Internal server error"});
});
app.listen(PORT,()=>console.log(`EasyRecover API running at http://localhost:${PORT}`));
