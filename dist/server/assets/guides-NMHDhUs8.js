import { Link } from "@tanstack/react-router";
import { n as Footer, t as Navbar } from "./Navbar-C98MClU9.js";
import { s as Route } from "./router-BR9-dhBM.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/routes/guides.tsx?tsr-split=component
var GUIDES = [
	{
		title: "Building a Student Portfolio Flyer",
		image: "/images/guide_portfolio.jpg",
		summary: "Show concrete coursework samples, clear scope limits (word counts, revision caps), and realistic turnaround times."
	},
	{
		title: "Pricing Student Gigs in MYR (RM)",
		image: "/images/cat_design.jpg",
		summary: "Anchor rates to peer budgets (RM 10–RM 60 for focused tasks) while keeping deliverables explicit before payment."
	},
	{
		title: "Balancing Semester Deadlines & Orders",
		image: "/images/guide_time.jpg",
		summary: "Toggle listings inactive during exam weeks and confirm campus meetup windows early in on-platform chat."
	}
];
function GuidesPage() {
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
						children: "Student Seller & Buyer Guides"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mt-2 max-w-2xl text-sm text-[#4B3D60]",
						children: "Practical playbooks for scoping assignments, pricing in RM, and delivering safely across UiTM campuses."
					}),
					/* @__PURE__ */ jsx("div", {
						className: "mt-8 grid gap-6 md:grid-cols-3",
						children: GUIDES.map((g) => /* @__PURE__ */ jsxs("article", {
							className: "flyer-paper p-5",
							children: [
								/* @__PURE__ */ jsx("span", {
									"aria-hidden": "true",
									className: "tape-pin-left"
								}),
								/* @__PURE__ */ jsx("img", {
									src: g.image,
									alt: g.title,
									className: "aspect-[16/10] w-full rounded-lg object-cover"
								}),
								/* @__PURE__ */ jsx("h2", {
									className: "mt-4 text-lg font-bold text-[#330066]",
									children: g.title
								}),
								/* @__PURE__ */ jsx("p", {
									className: "mt-2 text-xs leading-relaxed text-[#4B3D60]",
									children: g.summary
								})
							]
						}, g.title))
					}),
					/* @__PURE__ */ jsx("div", {
						className: "mt-10",
						children: /* @__PURE__ */ jsx(Link, {
							to: "/marketplace",
							search: {
								search: "",
								campus: void 0,
								tag: "",
								page: 1
							},
							className: "inline-block bg-[#330066] px-5 py-3 text-sm font-bold text-white",
							children: "Explore Active Student Listings"
						})
					})
				]
			}),
			/* @__PURE__ */ jsx(Footer, {})
		]
	});
}
export { GuidesPage as component };
