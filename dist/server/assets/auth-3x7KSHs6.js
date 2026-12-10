import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "../server.js";
import { z } from "zod";
// node_modules/.pnpm/@tanstack+start-server-core@1.169.46/node_modules/@tanstack/start-server-core/dist/esm/createSsrRpc.js
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
// src/server/auth.ts
var getCurrentUser = createServerFn({ method: "GET" }).handler(createSsrRpc("9175d90fc1a6f058cb1cf4674a16c41f52b91968bc1e8cfac33cb57fea0adfaa"));
var loginStudent = createServerFn({ method: "POST" }).validator(z.object({
	email: z.string().trim().email("Enter a valid @student.uitm.edu.my email."),
	password: z.string().min(1, "Password is required.")
})).handler(createSsrRpc("e4365d68de870e864d0f2991b4fcb4d99edbc6142a9b9bf4a63943c0e4095e79"));
var registerStudent = createServerFn({ method: "POST" }).validator(z.object({
	email: z.string().trim().email(),
	name: z.string().trim().min(2, "Full name must be at least 2 characters."),
	password: z.string().min(6, "Password must be at least 6 characters."),
	campus: z.string().trim().min(2, "Please select your UiTM campus.")
})).handler(createSsrRpc("4b852d7a4cdc09c5837d025c65e315dfee1696f5f1619fc9a9a091188c600cae"));
var verifyStudentOtp = createServerFn({ method: "POST" }).validator(z.object({
	email: z.string().trim().email(),
	otp: z.string().trim().length(6, "Enter the 6-digit verification code.")
})).handler(createSsrRpc("b0a214085df418d55417c345bb3cba72240b18e63212efc93ebd198876aaa081"));
createServerFn({ method: "POST" }).validator(z.object({ campus: z.string().trim().min(2) })).handler(createSsrRpc("6b2894df028e2f36cdc639e69fab6fab16fc5d53656f280ea949b620a7231cf0"));
var logoutStudent = createServerFn({ method: "POST" }).handler(createSsrRpc("20dee0a10a1c864b8fc0dbbf051d9c82a9c42a6330c046fbcc2042a35686b6ba"));
export { verifyStudentOtp as a, registerStudent as i, loginStudent as n, createSsrRpc as o, logoutStudent as r, getCurrentUser as t };
