import { n as CANONICAL_FULL_NAME, r as SUPPORT_EMAIL, u as shortCampusName } from "./uitm-Bz8psKgy.js";
import { r as logoutStudent } from "./auth-3x7KSHs6.js";
import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { Menu, X } from "lucide-react";
// src/components/Footer.tsx
function Footer() {
	return /* @__PURE__ */ jsx("footer", {
		className: "border-t border-[#E5DFEF] bg-white text-[#14111D]",
		children: /* @__PURE__ */ jsxs("div", {
			className: "mx-auto flex max-w-[1344px] flex-col justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center lg:px-10",
			children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("div", {
				className: "flex items-center gap-2.5",
				children: [/* @__PURE__ */ jsx("span", {
					className: "flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#330066] p-1",
					children: /* @__PURE__ */ jsx("img", {
						src: "/images/STEP.svg",
						alt: "UiTM STEP",
						className: "h-full w-full object-contain"
					})
				}), /* @__PURE__ */ jsx("span", {
					className: "font-brand text-base font-bold text-[#330066]",
					children: CANONICAL_FULL_NAME
				})]
			}), /* @__PURE__ */ jsxs("p", {
				className: "mt-2 max-w-xl text-xs leading-relaxed text-[#4B3D60]",
				children: [
					"Verified peer-to-peer student services across all 34 Universiti Teknologi MARA campuses, priced in MYR (RM) and gated to",
					" ",
					/* @__PURE__ */ jsx("span", {
						className: "font-mono text-[#330066]",
						children: "@student.uitm.edu.my"
					}),
					" ",
					"accounts."
				]
			})] }), /* @__PURE__ */ jsxs("div", {
				className: "flex flex-wrap items-center gap-5 text-xs font-semibold text-[#330066]",
				children: [
					/* @__PURE__ */ jsx(Link, {
						to: "/marketplace",
						search: {
							search: "",
							campus: void 0,
							tag: "",
							page: 1
						},
						className: "underline-offset-4 hover:underline",
						children: "Marketplace"
					}),
					/* @__PURE__ */ jsx(Link, {
						to: "/how-it-works",
						className: "underline-offset-4 hover:underline",
						children: "How It Works"
					}),
					/* @__PURE__ */ jsx(Link, {
						to: "/guides",
						className: "underline-offset-4 hover:underline",
						children: "Student Guides"
					}),
					/* @__PURE__ */ jsx(Link, {
						to: "/register",
						className: "underline-offset-4 hover:underline",
						children: "Verify Student Email"
					}),
					/* @__PURE__ */ jsx("a", {
						href: `mailto:${SUPPORT_EMAIL}`,
						className: "font-mono text-[#4B3D60] hover:text-[#330066]",
						children: SUPPORT_EMAIL
					})
				]
			})]
		})
	});
}
// src/components/Navbar.tsx
function Navbar({ currentUser }) {
	const router = useRouter();
	const [mobileOpen, setMobileOpen] = useState(false);
	async function handleLogout() {
		await logoutStudent();
		setMobileOpen(false);
		await router.invalidate();
	}
	return /* @__PURE__ */ jsxs("header", {
		className: "sticky top-0 z-40 border-b border-[#E5DFEF] bg-white",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "mx-auto flex h-[76px] max-w-[1344px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10",
			children: [
				/* @__PURE__ */ jsxs(Link, {
					to: "/",
					className: "flex shrink-0 items-center gap-2.5 text-left sm:gap-3",
					children: [/* @__PURE__ */ jsx("span", {
						className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#330066] p-1.5 sm:h-11 sm:w-11",
						children: /* @__PURE__ */ jsx("img", {
							src: "/images/STEP.svg",
							alt: "UiTM STEP mark",
							className: "h-full w-full object-contain"
						})
					}), /* @__PURE__ */ jsxs("div", {
						className: "leading-tight",
						children: [/* @__PURE__ */ jsx("div", {
							className: "font-brand text-[20px] font-bold tracking-tight text-[#14111D] sm:text-[23px]",
							children: "UiTM STEP"
						}), /* @__PURE__ */ jsx("div", {
							className: "hidden text-[11px] font-medium text-[#5C4E73] sm:block",
							children: "Student Talent Empowerment Platform"
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("nav", {
					"aria-label": "Primary navigation",
					className: "hidden items-center gap-8 text-[14px] font-medium text-[#1B112B] md:flex",
					children: [
						/* @__PURE__ */ jsx(Link, {
							to: "/marketplace",
							search: {
								search: "",
								campus: void 0,
								tag: "",
								page: 1
							},
							className: "transition-colors hover:text-[#330066]",
							activeProps: { className: "font-semibold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-[6px]" },
							children: "Marketplace"
						}),
						/* @__PURE__ */ jsx(Link, {
							to: "/how-it-works",
							className: "transition-colors hover:text-[#330066]",
							activeProps: { className: "font-semibold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-[6px]" },
							children: "How It Works"
						}),
						/* @__PURE__ */ jsx(Link, {
							to: "/guides",
							className: "transition-colors hover:text-[#330066]",
							activeProps: { className: "font-semibold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-[6px]" },
							children: "Guides"
						}),
						currentUser && /* @__PURE__ */ jsx(Link, {
							to: "/dashboard",
							className: "transition-colors hover:text-[#330066]",
							activeProps: { className: "font-semibold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-[6px]" },
							children: "Dashboard"
						})
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "flex items-center gap-2.5",
					children: [currentUser ? /* @__PURE__ */ jsxs("div", {
						className: "hidden items-center gap-2.5 md:flex",
						children: [/* @__PURE__ */ jsxs(Link, {
							to: "/dashboard",
							className: "inline-flex items-center gap-2 rounded-full border border-[#DCD3EC] bg-[#F2EFF7] px-3.5 py-2 text-xs font-semibold text-[#330066]",
							children: [/* @__PURE__ */ jsx("span", { children: currentUser.name }), /* @__PURE__ */ jsx("span", {
								className: "border-l border-[#DCD3EC] pl-2 font-mono text-[11px] text-[#4B3D60]",
								children: shortCampusName(currentUser.campus)
							})]
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: handleLogout,
							className: "cursor-pointer rounded-full border border-[#330066] bg-white px-4 py-2 text-xs font-semibold text-[#330066] transition-colors hover:bg-[#330066] hover:text-white",
							children: "Sign out"
						})]
					}) : /* @__PURE__ */ jsxs(Link, {
						to: "/login",
						className: "inline-flex rounded-full bg-[#330066] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#24004A] sm:px-5 sm:py-2.5 sm:text-[13px]",
						children: [/* @__PURE__ */ jsx("span", {
							className: "sm:hidden",
							children: "Sign in"
						}), /* @__PURE__ */ jsx("span", {
							className: "hidden sm:inline",
							children: "Sign in with @student.uitm.edu.my"
						})]
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						"aria-label": mobileOpen ? "Close navigation menu" : "Open navigation menu",
						"aria-expanded": mobileOpen,
						onClick: () => setMobileOpen((prev) => !prev),
						className: "inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E2DAEE] bg-white text-[#330066] md:hidden",
						children: mobileOpen ? /* @__PURE__ */ jsx(X, { className: "h-5 w-5" }) : /* @__PURE__ */ jsx(Menu, { className: "h-5 w-5" })
					})]
				})
			]
		}), mobileOpen && /* @__PURE__ */ jsx("div", {
			className: "border-t border-[#E5DFEF] bg-white px-4 py-4 md:hidden",
			children: /* @__PURE__ */ jsxs("div", {
				className: "flex flex-col gap-3 text-sm font-semibold text-[#1B112B]",
				children: [
					/* @__PURE__ */ jsx(Link, {
						to: "/marketplace",
						search: {
							search: "",
							campus: void 0,
							tag: "",
							page: 1
						},
						onClick: () => setMobileOpen(false),
						className: "py-1.5 hover:text-[#330066]",
						children: "Marketplace"
					}),
					/* @__PURE__ */ jsx(Link, {
						to: "/how-it-works",
						onClick: () => setMobileOpen(false),
						className: "py-1.5 hover:text-[#330066]",
						children: "How It Works"
					}),
					/* @__PURE__ */ jsx(Link, {
						to: "/guides",
						onClick: () => setMobileOpen(false),
						className: "py-1.5 hover:text-[#330066]",
						children: "Guides"
					}),
					currentUser ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs(Link, {
						to: "/dashboard",
						onClick: () => setMobileOpen(false),
						className: "py-1.5 text-[#330066]",
						children: [
							"Dashboard (",
							shortCampusName(currentUser.campus),
							")"
						]
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: handleLogout,
						className: "mt-1 w-full cursor-pointer rounded-full border border-[#330066] py-2 text-center text-xs font-semibold text-[#330066]",
						children: "Sign out"
					})] }) : /* @__PURE__ */ jsx(Link, {
						to: "/login",
						onClick: () => setMobileOpen(false),
						className: "mt-1 block rounded-full bg-[#330066] px-4 py-2.5 text-center text-xs font-semibold text-white",
						children: "Sign in with @student.uitm.edu.my"
					})
				]
			})
		})]
	});
}
export { Footer as n, Navbar as t };
