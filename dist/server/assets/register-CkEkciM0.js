import { useForm } from "@tanstack/react-form";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { n as Footer, t as Navbar } from "./Navbar-C98MClU9.js";
import { a as extractStudentId, i as UITM_CAMPUSES } from "./uitm-Bz8psKgy.js";
import { a as verifyStudentOtp, i as registerStudent } from "./auth-3x7KSHs6.js";
import { r as Route } from "./router-BR9-dhBM.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/routes/register.tsx?tsr-split=component
function RegisterPage() {
	const { currentUser } = Route.useRouteContext();
	const router = useRouter();
	const navigate = useNavigate();
	const [error, setError] = useState(null);
	const [pendingOtp, setPendingOtp] = useState(null);
	const [otpInput, setOtpInput] = useState("");
	const form = useForm({
		defaultValues: {
			email: "",
			name: "",
			password: "",
			campus: UITM_CAMPUSES[0].value
		},
		onSubmit: async ({ value }) => {
			setError(null);
			const res = await registerStudent({ data: value });
			if (!res.ok) {
				setError(res.error);
				return;
			}
			setPendingOtp({
				email: res.email,
				devOtp: res.devOtp
			});
		}
	});
	async function handleVerifyOtp(e) {
		e.preventDefault();
		if (!pendingOtp) return;
		setError(null);
		const res = await verifyStudentOtp({ data: {
			email: pendingOtp.email,
			otp: otpInput
		} });
		if (!res.ok) {
			setError(res.error);
			return;
		}
		await router.invalidate();
		await navigate({
			to: "/marketplace",
			search: {
				search: "",
				campus: void 0,
				tag: "",
				page: 1
			}
		});
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "pinboard-surface flex min-h-screen flex-col text-[#14111D]",
		children: [
			/* @__PURE__ */ jsx(Navbar, { currentUser }),
			/* @__PURE__ */ jsx("main", {
				className: "mx-auto w-full max-w-md flex-1 px-4 py-12",
				children: /* @__PURE__ */ jsxs("div", {
					className: "flyer-paper p-8",
					children: [
						/* @__PURE__ */ jsx("span", {
							"aria-hidden": "true",
							className: "tape-pin-left"
						}),
						/* @__PURE__ */ jsx("span", {
							"aria-hidden": "true",
							className: "tape-pin-right"
						}),
						/* @__PURE__ */ jsx("h1", {
							className: "font-display text-2xl font-bold text-[#330066]",
							children: pendingOtp ? "Verify Student OTP" : "Register with Student ID"
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "mt-1 text-xs text-[#4B3D60]",
							children: [
								"Requires a 10-digit ",
								/* @__PURE__ */ jsx("span", {
									className: "font-mono",
									children: "@student.uitm.edu.my"
								}),
								" email."
							]
						}),
						error && /* @__PURE__ */ jsx("div", {
							className: "mt-4 border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-800",
							children: error
						}),
						pendingOtp ? /* @__PURE__ */ jsxs("form", {
							onSubmit: handleVerifyOtp,
							className: "mt-6 space-y-4",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "border border-[#DCD3EC] bg-[#F2EFF7] p-3 text-xs text-[#330066]",
									children: [
										"Dev OTP for ",
										/* @__PURE__ */ jsx("span", {
											className: "font-mono",
											children: pendingOtp.email
										}),
										":",
										" ",
										/* @__PURE__ */ jsx("strong", {
											className: "font-mono",
											children: pendingOtp.devOtp
										})
									]
								}),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
									htmlFor: "otp-code",
									className: "block text-xs font-bold text-[#1B112B]",
									children: "6-Digit Verification Code"
								}), /* @__PURE__ */ jsx("input", {
									id: "otp-code",
									type: "text",
									maxLength: 6,
									required: true,
									value: otpInput,
									onChange: (e) => setOtpInput(e.target.value),
									className: "mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 font-mono text-base tracking-widest text-[#1B112B]"
								})] }),
								/* @__PURE__ */ jsx("button", {
									type: "submit",
									className: "w-full cursor-pointer bg-[#330066] px-4 py-3 text-sm font-bold text-white",
									children: "Verify & Enter Marketplace"
								})
							]
						}) : /* @__PURE__ */ jsxs("form", {
							onSubmit: (e) => {
								e.preventDefault();
								form.handleSubmit();
							},
							className: "mt-6 space-y-4",
							children: [
								/* @__PURE__ */ jsx(form.Field, {
									name: "email",
									children: (field) => {
										const extracted = extractStudentId(field.state.value);
										return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
											htmlFor: "reg-email",
											className: "block text-xs font-bold text-[#1B112B]",
											children: "Student Email"
										}), /* @__PURE__ */ jsx("input", {
											id: "reg-email",
											type: "email",
											required: true,
											value: field.state.value,
											onChange: (e) => field.handleChange(e.target.value),
											placeholder: "2024123456@student.uitm.edu.my",
											className: "mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#1B112B]"
										})] }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
											className: "block text-xs font-bold text-[#4B3D60]",
											children: "Extracted 10-Digit Student ID"
										}), /* @__PURE__ */ jsx("input", {
											type: "text",
											readOnly: true,
											value: extracted ?? "",
											placeholder: "Auto-extracted from email",
											className: "mt-1 w-full border border-[#DCD3EC] bg-[#F2EFF7] px-3 py-2 font-mono text-xs text-[#330066]"
										})] })] });
									}
								}),
								/* @__PURE__ */ jsx(form.Field, {
									name: "name",
									children: (field) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
										htmlFor: "reg-name",
										className: "block text-xs font-bold text-[#1B112B]",
										children: "Full Name"
									}), /* @__PURE__ */ jsx("input", {
										id: "reg-name",
										type: "text",
										required: true,
										value: field.state.value,
										onChange: (e) => field.handleChange(e.target.value),
										className: "mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#1B112B]"
									})] })
								}),
								/* @__PURE__ */ jsx(form.Field, {
									name: "campus",
									children: (field) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
										htmlFor: "reg-campus",
										className: "block text-xs font-bold text-[#1B112B]",
										children: "Home UiTM Campus"
									}), /* @__PURE__ */ jsx("select", {
										id: "reg-campus",
										value: field.state.value,
										onChange: (e) => field.handleChange(e.target.value),
										className: "mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#1B112B]",
										children: UITM_CAMPUSES.map((c) => /* @__PURE__ */ jsxs("option", {
											value: c.value,
											children: [
												c.label,
												" (",
												c.state,
												")"
											]
										}, c.code))
									})] })
								}),
								/* @__PURE__ */ jsx(form.Field, {
									name: "password",
									children: (field) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
										htmlFor: "reg-password",
										className: "block text-xs font-bold text-[#1B112B]",
										children: "Password"
									}), /* @__PURE__ */ jsx("input", {
										id: "reg-password",
										type: "password",
										minLength: 6,
										required: true,
										value: field.state.value,
										onChange: (e) => field.handleChange(e.target.value),
										className: "mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#1B112B]"
									})] })
								}),
								/* @__PURE__ */ jsx("button", {
									type: "submit",
									className: "w-full cursor-pointer bg-[#330066] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#25004D]",
									children: "Create Verified Account"
								})
							]
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "mt-5 text-center text-xs text-[#4B3D60]",
							children: [
								"Already registered?",
								" ",
								/* @__PURE__ */ jsx(Link, {
									to: "/login",
									className: "font-bold text-[#330066] underline",
									children: "Sign in"
								})
							]
						})
					]
				})
			}),
			/* @__PURE__ */ jsx(Footer, {})
		]
	});
}
export { RegisterPage as component };
