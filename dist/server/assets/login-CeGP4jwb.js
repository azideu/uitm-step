import { useForm } from "@tanstack/react-form";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { n as Footer, t as Navbar } from "./Navbar-C98MClU9.js";
import { n as loginStudent } from "./auth-3x7KSHs6.js";
import { a as Route } from "./router-BR9-dhBM.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/routes/login.tsx?tsr-split=component
function LoginPage() {
	const { currentUser } = Route.useRouteContext();
	const router = useRouter();
	const navigate = useNavigate();
	const [serverError, setServerError] = useState(null);
	const form = useForm({
		defaultValues: {
			email: "",
			password: ""
		},
		onSubmit: async ({ value }) => {
			setServerError(null);
			const res = await loginStudent({ data: value });
			if (!res.ok) {
				setServerError(res.error);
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
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "pinboard-surface flex min-h-screen flex-col text-[#14111D]",
		children: [
			/* @__PURE__ */ jsx(Navbar, { currentUser }),
			/* @__PURE__ */ jsx("main", {
				className: "mx-auto w-full max-w-md flex-1 px-4 py-14",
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
							children: "Sign in to UiTM STEP"
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "mt-1 text-xs text-[#4B3D60]",
							children: [
								"Verified ",
								/* @__PURE__ */ jsx("span", {
									className: "font-mono",
									children: "@student.uitm.edu.my"
								}),
								" student accounts only."
							]
						}),
						serverError && /* @__PURE__ */ jsx("div", {
							className: "mt-4 border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-800",
							children: serverError
						}),
						/* @__PURE__ */ jsxs("form", {
							onSubmit: (e) => {
								e.preventDefault();
								form.handleSubmit();
							},
							className: "mt-6 space-y-4",
							children: [
								/* @__PURE__ */ jsx(form.Field, {
									name: "email",
									children: (field) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
										htmlFor: "login-email",
										className: "block text-xs font-bold text-[#1B112B]",
										children: "UiTM Student Email"
									}), /* @__PURE__ */ jsx("input", {
										id: "login-email",
										type: "email",
										required: true,
										value: field.state.value,
										onChange: (e) => field.handleChange(e.target.value),
										placeholder: "2024000005@student.uitm.edu.my",
										className: "mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#1B112B]"
									})] })
								}),
								/* @__PURE__ */ jsx(form.Field, {
									name: "password",
									children: (field) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
										htmlFor: "login-password",
										className: "block text-xs font-bold text-[#1B112B]",
										children: "Password"
									}), /* @__PURE__ */ jsx("input", {
										id: "login-password",
										type: "password",
										required: true,
										value: field.state.value,
										onChange: (e) => field.handleChange(e.target.value),
										className: "mt-1.5 w-full border border-[#DCD3EC] bg-[#F8F6FC] px-3 py-2.5 text-sm text-[#1B112B]"
									})] })
								}),
								/* @__PURE__ */ jsx("button", {
									type: "submit",
									className: "w-full cursor-pointer bg-[#330066] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#25004D]",
									children: "Sign In"
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mt-5 border border-[#DCD3EC] bg-[#F2EFF7] p-3 text-xs text-[#4B3D60]",
							children: [
								"Seed test student: ",
								/* @__PURE__ */ jsx("span", {
									className: "font-mono font-semibold text-[#330066]",
									children: "2024000005@student.uitm.edu.my"
								}),
								" / password ",
								/* @__PURE__ */ jsx("span", {
									className: "font-mono font-semibold text-[#330066]",
									children: "password"
								})
							]
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "mt-5 text-center text-xs text-[#4B3D60]",
							children: [
								"New UiTM student?",
								" ",
								/* @__PURE__ */ jsx(Link, {
									to: "/register",
									className: "font-bold text-[#330066] underline",
									children: "Verify your 10-digit student email"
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
export { LoginPage as component };
