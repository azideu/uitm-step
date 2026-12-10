import { Link } from "@tanstack/react-router";
import { n as Footer, t as Navbar } from "./Navbar-C98MClU9.js";
import { o as Route } from "./router-BR9-dhBM.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/routes/how-it-works.tsx?tsr-split=component
var STEPS = [
	{
		stage: "Pending",
		title: "1. Verify & Place Order",
		detail: "Sign in using your 10-digit @student.uitm.edu.my email, filter listings by your local campus or all 34 campuses, and place an order."
	},
	{
		stage: "Paid",
		title: "2. Confirm Settlement",
		detail: "Settle the agreed RM rate via on-platform checkout to receive a traceable STEP-TXN reference number."
	},
	{
		stage: "Delivered",
		title: "3. On-Platform Chat & Handover",
		detail: "Coordinate project files or campus meetup handovers directly inside UiTM STEP chat without moving off-platform."
	},
	{
		stage: "Complete",
		title: "4. Mark Complete & Review",
		detail: "Confirm receipt once deliverables match the brief and post a verified 1–5 star rating for your peer."
	}
];
function HowItWorksPage() {
	const { currentUser } = Route.useRouteContext();
	return /* @__PURE__ */ jsxs("div", {
		className: "pinboard-surface flex min-h-screen flex-col text-[#14111D]",
		children: [
			/* @__PURE__ */ jsx(Navbar, { currentUser }),
			/* @__PURE__ */ jsxs("main", {
				className: "mx-auto w-full max-w-[1100px] flex-1 px-4 py-12 sm:px-6",
				children: [
					/* @__PURE__ */ jsx("h1", {
						className: "font-display text-3xl font-bold text-[#330066]",
						children: "How UiTM STEP Works"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mt-2 max-w-2xl text-sm text-[#4B3D60]",
						children: "Every peer-to-peer hire moves through four explicit order stages with verified student identities and on-platform accountability."
					}),
					/* @__PURE__ */ jsx("div", {
						className: "mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4",
						children: STEPS.map((s) => /* @__PURE__ */ jsxs("div", {
							className: "flyer-paper p-5",
							children: [
								/* @__PURE__ */ jsx("span", {
									"aria-hidden": "true",
									className: "tape-pin-left"
								}),
								/* @__PURE__ */ jsx("span", {
									className: "inline-block rounded bg-[#FFD700] px-2.5 py-0.5 font-mono text-xs font-bold uppercase text-[#330066]",
									children: s.stage
								}),
								/* @__PURE__ */ jsx("h2", {
									className: "mt-3 text-base font-bold text-[#1B112B]",
									children: s.title
								}),
								/* @__PURE__ */ jsx("p", {
									className: "mt-2 text-xs leading-relaxed text-[#4B3D60]",
									children: s.detail
								})
							]
						}, s.stage))
					}),
					/* @__PURE__ */ jsx("div", {
						className: "mt-10 flex gap-3",
						children: /* @__PURE__ */ jsx(Link, {
							to: "/marketplace",
							search: {
								search: "",
								campus: void 0,
								tag: "",
								page: 1
							},
							className: "bg-[#330066] px-5 py-3 text-sm font-bold text-white",
							children: "Browse Student Marketplace"
						})
					})
				]
			}),
			/* @__PURE__ */ jsx(Footer, {})
		]
	});
}
export { HowItWorksPage as component };
