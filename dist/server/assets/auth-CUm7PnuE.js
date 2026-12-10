import { c as users, l as createServerRpc, o as sessions, t as getDb } from "./db-B0iHFhK5.js";
import crypto from "node:crypto";
import { a as getCookie, i as deleteCookie, o as setCookie, t as createServerFn } from "../server.js";
import bcrypt from "bcryptjs";
import { eq, or } from "drizzle-orm";
import { z } from "zod";
import { a as extractStudentId, l as isUitmStudentEmail } from "./uitm-Bz8psKgy.js";
// src/server/auth.ts?tss-serverfn-split
var SESSION_COOKIE_NAME = "uitm_step_session";
var SESSION_TTL_MS = 864e5;
async function resolveSessionUser() {
	const token = getCookie(SESSION_COOKIE_NAME);
	if (!token) return null;
	const db = await getDb();
	const row = (await db.select({
		sessionId: sessions.id,
		expiresAt: sessions.expiresAt,
		userId: users.userId,
		studentId: users.studentId,
		name: users.name,
		email: users.email,
		campus: users.campus,
		role: users.role,
		isVerified: users.isVerified,
		profilePicture: users.profilePicture,
		bio: users.bio
	}).from(sessions).innerJoin(users, eq(sessions.userId, users.userId)).where(eq(sessions.id, token)).limit(1))[0];
	if (!row) return null;
	if (row.expiresAt.getTime() < Date.now()) {
		await db.delete(sessions).where(eq(sessions.id, token));
		return null;
	}
	return {
		userId: row.userId,
		studentId: row.studentId,
		name: row.name,
		email: row.email,
		campus: row.campus,
		role: row.role,
		isVerified: row.isVerified,
		profilePicture: row.profilePicture,
		bio: row.bio
	};
}
async function createUserSession(userId) {
	const db = await getDb();
	const sessionId = crypto.randomBytes(32).toString("hex");
	const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
	await db.insert(sessions).values({
		id: sessionId,
		userId,
		data: JSON.stringify({ userId }),
		expiresAt
	});
	setCookie(SESSION_COOKIE_NAME, sessionId, {
		httpOnly: true,
		sameSite: "lax",
		path: "/",
		maxAge: Math.floor(SESSION_TTL_MS / 1e3),
		secure: true
	});
}
var getCurrentUser_createServerFn_handler = createServerRpc({
	id: "9175d90fc1a6f058cb1cf4674a16c41f52b91968bc1e8cfac33cb57fea0adfaa",
	name: "getCurrentUser",
	filename: "src/server/auth.ts"
}, (opts) => getCurrentUser.__executeServer(opts));
var getCurrentUser = createServerFn({ method: "GET" }).handler(getCurrentUser_createServerFn_handler, async () => {
	return resolveSessionUser();
});
var loginStudent_createServerFn_handler = createServerRpc({
	id: "e4365d68de870e864d0f2991b4fcb4d99edbc6142a9b9bf4a63943c0e4095e79",
	name: "loginStudent",
	filename: "src/server/auth.ts"
}, (opts) => loginStudent.__executeServer(opts));
var loginStudent = createServerFn({ method: "POST" }).validator(z.object({
	email: z.string().trim().email("Enter a valid @student.uitm.edu.my email."),
	password: z.string().min(1, "Password is required.")
})).handler(loginStudent_createServerFn_handler, async ({ data }) => {
	const email = data.email.toLowerCase();
	const [user] = await (await getDb()).select().from(users).where(eq(users.email, email)).limit(1);
	if (!user) return {
		ok: false,
		error: "Invalid UiTM email or password."
	};
	if (!await bcrypt.compare(data.password, user.password)) return {
		ok: false,
		error: "Invalid UiTM email or password."
	};
	if (!user.isVerified) return {
		ok: false,
		error: "Account email is not verified yet. Complete OTP verification first.",
		needsVerification: true
	};
	await createUserSession(user.userId);
	return {
		ok: true,
		user: {
			userId: user.userId,
			studentId: user.studentId,
			name: user.name,
			email: user.email,
			campus: user.campus,
			role: user.role,
			isVerified: user.isVerified,
			profilePicture: user.profilePicture,
			bio: user.bio
		}
	};
});
var registerStudent_createServerFn_handler = createServerRpc({
	id: "4b852d7a4cdc09c5837d025c65e315dfee1696f5f1619fc9a9a091188c600cae",
	name: "registerStudent",
	filename: "src/server/auth.ts"
}, (opts) => registerStudent.__executeServer(opts));
var registerStudent = createServerFn({ method: "POST" }).validator(z.object({
	email: z.string().trim().email(),
	name: z.string().trim().min(2, "Full name must be at least 2 characters."),
	password: z.string().min(6, "Password must be at least 6 characters."),
	campus: z.string().trim().min(2, "Please select your UiTM campus.")
})).handler(registerStudent_createServerFn_handler, async ({ data }) => {
	const email = data.email.toLowerCase();
	if (!isUitmStudentEmail(email)) return {
		ok: false,
		error: "Account registration requires a 10-digit @student.uitm.edu.my email address."
	};
	const studentId = extractStudentId(email);
	if (!studentId) return {
		ok: false,
		error: "Could not extract a 10-digit Student ID from your email."
	};
	const db = await getDb();
	if ((await db.select({ userId: users.userId }).from(users).where(or(eq(users.email, email), eq(users.studentId, studentId))).limit(1)).length > 0) return {
		ok: false,
		error: "An account with this student email or Student ID already exists."
	};
	const hashedPassword = await bcrypt.hash(data.password, 10);
	const otpCode = String(crypto.randomInt(1e5, 999999));
	await db.insert(users).values({
		studentId,
		name: data.name,
		email,
		password: hashedPassword,
		campus: data.campus,
		role: "student",
		isVerified: false,
		otpCode
	});
	return {
		ok: true,
		email,
		studentId,
		devOtp: otpCode
	};
});
var verifyStudentOtp_createServerFn_handler = createServerRpc({
	id: "b0a214085df418d55417c345bb3cba72240b18e63212efc93ebd198876aaa081",
	name: "verifyStudentOtp",
	filename: "src/server/auth.ts"
}, (opts) => verifyStudentOtp.__executeServer(opts));
var verifyStudentOtp = createServerFn({ method: "POST" }).validator(z.object({
	email: z.string().trim().email(),
	otp: z.string().trim().length(6, "Enter the 6-digit verification code.")
})).handler(verifyStudentOtp_createServerFn_handler, async ({ data }) => {
	const email = data.email.toLowerCase();
	const db = await getDb();
	const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
	if (!user) return {
		ok: false,
		error: "Student account not found."
	};
	if (user.otpCode !== data.otp) return {
		ok: false,
		error: "Invalid 6-digit OTP code."
	};
	await db.update(users).set({
		isVerified: true,
		otpCode: null
	}).where(eq(users.userId, user.userId));
	await createUserSession(user.userId);
	return { ok: true };
});
var completeCampusSelection_createServerFn_handler = createServerRpc({
	id: "6b2894df028e2f36cdc639e69fab6fab16fc5d53656f280ea949b620a7231cf0",
	name: "completeCampusSelection",
	filename: "src/server/auth.ts"
}, (opts) => completeCampusSelection.__executeServer(opts));
var completeCampusSelection = createServerFn({ method: "POST" }).validator(z.object({ campus: z.string().trim().min(2) })).handler(completeCampusSelection_createServerFn_handler, async ({ data }) => {
	const user = await resolveSessionUser();
	if (!user) return {
		ok: false,
		error: "Authentication required."
	};
	await (await getDb()).update(users).set({ campus: data.campus }).where(eq(users.userId, user.userId));
	return { ok: true };
});
var logoutStudent_createServerFn_handler = createServerRpc({
	id: "20dee0a10a1c864b8fc0dbbf051d9c82a9c42a6330c046fbcc2042a35686b6ba",
	name: "logoutStudent",
	filename: "src/server/auth.ts"
}, (opts) => logoutStudent.__executeServer(opts));
var logoutStudent = createServerFn({ method: "POST" }).handler(logoutStudent_createServerFn_handler, async () => {
	const token = getCookie(SESSION_COOKIE_NAME);
	if (token) await (await getDb()).delete(sessions).where(eq(sessions.id, token));
	deleteCookie(SESSION_COOKIE_NAME, { path: "/" });
	return { ok: true };
});
export { completeCampusSelection_createServerFn_handler, getCurrentUser_createServerFn_handler, loginStudent_createServerFn_handler, logoutStudent_createServerFn_handler, registerStudent_createServerFn_handler, verifyStudentOtp_createServerFn_handler };
