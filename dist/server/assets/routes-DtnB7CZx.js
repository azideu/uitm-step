import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, ChevronUp, Search, ShieldCheck, Star } from "lucide-react";
import { useState } from "react";
import { t as FlyerCard } from "./FlyerCard-C6CV8egG.js";
import { n as Footer, t as Navbar } from "./Navbar-C98MClU9.js";
import { o as formatRm, t as CAMPUS_STATES, u as shortCampusName } from "./uitm-Bz8psKgy.js";
import { f as getCampusDirectory, g as listTags, h as listGigs, m as getGigById, p as getFeaturedGigs, u as Route } from "./router-BR9-dhBM.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/components/HeroSection.tsx
var CARD_SLOTS = [
	{
		posClass: "top-0 left-0 w-[296px] -rotate-[2deg] z-10",
		avatarBg: "bg-[#330066]"
	},
	{
		posClass: "top-[154px] right-0 w-[296px] rotate-[1.5deg] z-20",
		avatarBg: "bg-[#0B5E48]"
	},
	{
		posClass: "bottom-0 left-6 w-[296px] -rotate-[1deg] z-30",
		avatarBg: "bg-[#4F1A85]"
	}
];
function getInitials(name) {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
	return (parts[0]?.slice(0, 2) || "US").toUpperCase();
}
function selectShowcaseCards(gigs) {
	if (gigs.length <= 3) return gigs;
	const candidate = [
		gigs[0],
		gigs[1],
		gigs[3]
	].filter(Boolean);
	if (new Set(candidate.map((g) => g.gigId)).size === 3) return candidate;
	return gigs.slice(0, 3);
}
function HeroSection({ showcaseGigs, tags }) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [query, setQuery] = useState("");
	const cards = selectShowcaseCards(showcaseGigs);
	function handleSubmit(e) {
		e.preventDefault();
		navigate({
			to: "/marketplace",
			search: {
				search: query.trim(),
				campus: void 0,
				tag: "",
				page: 1
			}
		});
	}
	return /* @__PURE__ */ jsxs("section", {
		id: "hero-section",
		className: "relative overflow-hidden border-b border-[#E5DFEF] bg-[#FAF8FD]",
		children: [/* @__PURE__ */ jsxs("div", {
			"aria-hidden": "true",
			className: "pointer-events-none absolute inset-0 overflow-hidden",
			children: [
				/* @__PURE__ */ jsx("img", {
					src: "/images/hero_bg.jpg",
					alt: "",
					className: "h-full w-full object-cover opacity-[0.34]"
				}),
				/* @__PURE__ */ jsx("div", { className: "hero-ambient-purple top-[-60px] left-[4%]" }),
				/* @__PURE__ */ jsx("div", { className: "hero-ambient-gold right-[8%] bottom-[-40px]" }),
				/* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-gradient-to-r from-[#FAF8FD]/90 via-[#F5F1FA]/72 to-[#F2EFF7]/42" }),
				/* @__PURE__ */ jsx("div", { className: "absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#F2EFF7]" })
			]
		}), /* @__PURE__ */ jsx("div", {
			className: "relative z-10 mx-auto max-w-[1344px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20",
			children: /* @__PURE__ */ jsxs("div", {
				className: "grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "lg:col-span-7",
					children: [
						/* @__PURE__ */ jsxs("h1", {
							className: "font-display text-[40px] leading-[1.06] font-bold tracking-[-0.03em] text-[#14111D] sm:text-5xl lg:text-[58px]",
							children: [
								"Student talent,",
								/* @__PURE__ */ jsx("br", {}),
								"tailored for",
								" ",
								/* @__PURE__ */ jsx("span", {
									className: "text-[#330066]",
									children: "you."
								})
							]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "mt-5 max-w-xl text-base leading-relaxed text-[#4B3D60] sm:text-lg",
							children: "Discover verified UiTM student talent across 34 campuses for assignments, creative projects, or campus needs — priced in RM."
						}),
						/* @__PURE__ */ jsxs("form", {
							onSubmit: handleSubmit,
							className: "hero-glass-surface mt-7 flex max-w-2xl items-center gap-2 rounded-2xl p-2",
							children: [
								/* @__PURE__ */ jsx("label", {
									htmlFor: "hero-search",
									className: "sr-only",
									children: "What service do you need today?"
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "flex min-w-0 flex-1 items-center gap-2 pl-2",
									children: [/* @__PURE__ */ jsx(Search, {
										"aria-hidden": "true",
										className: "h-4 w-4 shrink-0 text-[#65577B] sm:h-5 sm:w-5"
									}), /* @__PURE__ */ jsx("input", {
										id: "hero-search",
										type: "search",
										value: query,
										onChange: (e) => setQuery(e.target.value),
										placeholder: "What service do you need today?",
										className: "h-11 min-w-0 w-full bg-transparent text-[13px] text-[#14111D] placeholder-[#65577B] focus:outline-none sm:text-base"
									})]
								}),
								/* @__PURE__ */ jsx("button", {
									type: "submit",
									className: "h-11 shrink-0 cursor-pointer rounded-full bg-[#330066] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#24004A] sm:px-7",
									children: "Search"
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mt-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4B3D60]",
							children: [/* @__PURE__ */ jsx("span", {
								className: "mr-1 text-[#14111D]",
								children: "Popular:"
							}), tags.map((t) => /* @__PURE__ */ jsx(Link, {
								to: "/marketplace",
								search: {
									search: "",
									campus: void 0,
									tag: t.name,
									page: 1
								},
								className: "hero-glass-chip rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#1B112B]",
								children: t.name
							}, t.tagId))]
						})
					]
				}), /* @__PURE__ */ jsx("div", {
					className: "relative hidden h-[460px] w-full lg:col-span-5 lg:block",
					children: cards.map((gig, idx) => {
						const slot = CARD_SLOTS[idx % CARD_SLOTS.length];
						const primaryTag = gig.tags[0] || gig.category;
						return /* @__PURE__ */ jsxs(Link, {
							to: "/gigs/$gigId",
							params: { gigId: String(gig.gigId) },
							onMouseEnter: () => {
								queryClient.prefetchQuery({
									queryKey: ["gig", gig.gigId],
									queryFn: () => getGigById({ data: { gigId: gig.gigId } })
								});
							},
							className: `hero-glass-card absolute block rounded-xl p-5 ${slot.posClass}`,
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "flex items-center gap-3",
									children: [/* @__PURE__ */ jsx("span", {
										"aria-hidden": "true",
										className: `flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-brand text-xs font-bold text-white ${slot.avatarBg}`,
										children: getInitials(gig.sellerName)
									}), /* @__PURE__ */ jsxs("div", {
										className: "min-w-0 flex-1",
										children: [/* @__PURE__ */ jsx("div", {
											className: "truncate text-sm font-bold text-[#14111D]",
											children: gig.sellerName
										}), /* @__PURE__ */ jsxs("div", {
											className: "truncate text-xs font-medium text-[#4B3D60]",
											children: [
												gig.title,
												" (",
												gig.sellerCampusShort,
												")"
											]
										})]
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "mt-4 flex items-center justify-between gap-3 border-t border-[#E2DAEE]/80 pt-3",
									children: [/* @__PURE__ */ jsx("span", {
										className: "truncate font-mono text-[11px] font-bold uppercase tracking-wider text-[#330066]",
										children: primaryTag
									}), /* @__PURE__ */ jsx("span", {
										className: "shrink-0 font-mono text-sm font-bold text-[#14111D] tabular-nums",
										children: formatRm(gig.price)
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "mt-3 flex items-center justify-between gap-2 text-xs",
									children: [/* @__PURE__ */ jsxs("div", {
										className: "flex items-center gap-1.5 font-mono text-[#14111D] tabular-nums",
										children: [/* @__PURE__ */ jsx(Star, {
											"aria-hidden": "true",
											className: "h-3.5 w-3.5 fill-[#D99B00] text-[#D99B00]"
										}), gig.reviewCount > 0 ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("span", {
											className: "font-bold",
											children: gig.avgRating.toFixed(1)
										}), /* @__PURE__ */ jsxs("span", {
											className: "font-sans text-[#4B3D60]",
											children: [
												"(",
												gig.reviewCount,
												" ",
												gig.reviewCount === 1 ? "review" : "reviews",
												")"
											]
										})] }) : /* @__PURE__ */ jsx("span", {
											className: "font-semibold text-[#4B3D60]",
											children: "New"
										})]
									}), /* @__PURE__ */ jsxs("span", {
										className: "rounded border border-[#0B5E48]/45 bg-[#F1F8F5] px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-[0.05em] text-[#0B5E48]",
										children: ["VERIFIED · ", gig.sellerCampusCode]
									})]
								})
							]
						}, gig.gigId);
					})
				})]
			})
		})]
	});
}
// src/routes/index.tsx?tsr-split=component
var ORDER_STAGES = [
	{
		badge: "STAGE 01 · PENDING",
		title: "Verify & Place Order",
		body: "Sign in with a 10-digit @student.uitm.edu.my email, compare peers locally or nationwide, and open an order."
	},
	{
		badge: "STAGE 02 · PAID",
		title: "Confirm RM Settlement",
		body: "Record payment in MYR and receive a traceable STEP-TXN reference number tied directly to your order."
	},
	{
		badge: "STAGE 03 · DELIVERED",
		title: "On-Platform Handover",
		body: "Coordinate digital files or campus meetups inside UiTM STEP chat with built-in off-platform safety warnings."
	},
	{
		badge: "STAGE 04 · COMPLETE",
		title: "Approve & Review",
		body: "Mark delivery complete once work matches the brief and leave a verified 1–5 star rating for your peer."
	}
];
var HIGHLIGHT_CAMPUS_CODES = [
	"SHA",
	"PAL",
	"PPD",
	"SIK",
	"TPH",
	"MCH",
	"JGK",
	"ALG",
	"SGM",
	"PPH",
	"SPT",
	"ARA",
	"SMR",
	"KKN"
];
function LandingPage() {
	const { currentUser } = Route.useRouteContext();
	const navigate = useNavigate();
	const { data: featuredGigs } = useSuspenseQuery({
		queryKey: ["featured-gigs"],
		queryFn: () => getFeaturedGigs()
	});
	const { data: tags } = useSuspenseQuery({
		queryKey: ["tags"],
		queryFn: () => listTags()
	});
	const { data: campusDirectory } = useSuspenseQuery({
		queryKey: ["campus-directory"],
		queryFn: () => getCampusDirectory()
	});
	const homeCampusLabel = currentUser ? shortCampusName(currentUser.campus) : "Shah Alam";
	const [searchTerm, setSearchTerm] = useState("");
	const [campusScope, setCampusScope] = useState("all");
	const [selectedTag, setSelectedTag] = useState("");
	const [showAllBranches, setShowAllBranches] = useState(false);
	const isFiltered = searchTerm.trim() !== "" || campusScope === "local" || selectedTag !== "";
	const liveFilterParams = {
		search: searchTerm.trim(),
		campus: campusScope === "local" ? homeCampusLabel : "all",
		tag: selectedTag,
		page: 1,
		limit: 4
	};
	const { data: filteredResult, isFetching } = useQuery({
		queryKey: ["landing-live-gigs", liveFilterParams],
		queryFn: () => listGigs({ data: liveFilterParams }),
		enabled: isFiltered,
		placeholderData: (prev) => prev
	});
	const visibleGigs = isFiltered ? filteredResult?.items ?? featuredGigs : featuredGigs;
	const quickCampuses = campusDirectory.filter((c) => HIGHLIGHT_CAMPUS_CODES.includes(c.code));
	function resetFilters() {
		setSearchTerm("");
		setCampusScope("all");
		setSelectedTag("");
	}
	function handlePinboardSearchSubmit(e) {
		e.preventDefault();
		navigate({
			to: "/marketplace",
			search: {
				search: searchTerm.trim(),
				campus: campusScope === "local" ? homeCampusLabel : "all",
				tag: selectedTag,
				page: 1
			}
		});
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "pinboard-surface flex min-h-screen flex-col text-[#14111D]",
		children: [
			/* @__PURE__ */ jsx(Navbar, { currentUser }),
			/* @__PURE__ */ jsxs("main", {
				className: "flex-1",
				children: [
					/* @__PURE__ */ jsx(HeroSection, {
						showcaseGigs: featuredGigs,
						tags
					}),
					/* @__PURE__ */ jsx("section", {
						"aria-label": "Browse All 34 Campuses",
						className: "border-b border-[#E5DFEF] bg-white",
						children: /* @__PURE__ */ jsxs("div", {
							className: "mx-auto max-w-[1344px] px-4 py-4 sm:px-6 lg:px-10",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "flex items-center justify-between gap-3",
									children: [/* @__PURE__ */ jsx("h2", {
										className: "font-display text-[15px] font-bold text-[#14111D]",
										children: "Browse All 34 Campuses"
									}), /* @__PURE__ */ jsxs("button", {
										type: "button",
										onClick: () => setShowAllBranches((v) => !v),
										"aria-expanded": showAllBranches,
										className: "inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-bold text-[#330066] hover:underline",
										children: [showAllBranches ? "Hide state index" : "All branches by state", showAllBranches ? /* @__PURE__ */ jsx(ChevronUp, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ jsx(ChevronDown, { className: "h-3.5 w-3.5" })]
									})]
								}),
								/* @__PURE__ */ jsx("div", {
									className: "mt-2.5 flex flex-wrap items-center gap-1.5",
									children: quickCampuses.map((c) => /* @__PURE__ */ jsx(Link, {
										to: "/marketplace",
										search: {
											search: "",
											campus: c.label,
											tag: "",
											page: 1
										},
										className: "rounded border border-[#E2DAEE] bg-[#FAF9FC] px-2.5 py-1 text-[12px] font-medium text-[#1B112B] transition-colors hover:border-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]",
										children: c.label
									}, c.code))
								}),
								showAllBranches && /* @__PURE__ */ jsx("div", {
									className: "mt-5 grid gap-4 border-t border-[#E5DFEF] pt-5 sm:grid-cols-2 lg:grid-cols-4",
									children: CAMPUS_STATES.map((state) => {
										const branches = campusDirectory.filter((b) => b.state === state);
										return /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
											className: "font-mono text-[11px] font-bold uppercase tracking-wider text-[#330066]",
											children: state
										}), /* @__PURE__ */ jsx("ul", {
											className: "mt-2 space-y-1",
											children: branches.map((branch) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(Link, {
												to: "/marketplace",
												search: {
													search: "",
													campus: branch.label,
													tag: "",
													page: 1
												},
												className: "flex items-center justify-between rounded px-2 py-1 text-xs text-[#1B112B] transition-colors hover:bg-[#F2EFF7] hover:text-[#330066]",
												children: [/* @__PURE__ */ jsx("span", { children: branch.label }), /* @__PURE__ */ jsxs("span", {
													className: "font-mono text-[11px] text-[#65577B] tabular-nums",
													children: [
														branch.code,
														" · ",
														branch.gigCount
													]
												})]
											}) }, branch.code))
										})] }, state);
									})
								})
							]
						})
					}),
					/* @__PURE__ */ jsxs("section", {
						className: "mx-auto max-w-[1344px] px-4 pt-12 pb-6 sm:px-6 lg:px-10",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "flex flex-col justify-between gap-3 sm:flex-row sm:items-end",
								children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
									className: "font-display text-2xl font-bold tracking-tight text-[#330066] sm:text-3xl",
									children: "Featured Campus Pinboard"
								}), /* @__PURE__ */ jsx("p", {
									className: "mt-1 text-sm text-[#4B3D60]",
									children: "Filter live across your campus or all 34 UiTM branches before opening the full directory."
								})] }), /* @__PURE__ */ jsxs(Link, {
									to: "/marketplace",
									search: {
										search: "",
										campus: void 0,
										tag: "",
										page: 1
									},
									className: "inline-flex items-center gap-1.5 self-start text-xs font-bold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-4 sm:self-auto",
									children: ["View all listings", /* @__PURE__ */ jsx(ArrowRight, { className: "h-3.5 w-3.5" })]
								})]
							}),
							/* @__PURE__ */ jsxs("form", {
								onSubmit: handlePinboardSearchSubmit,
								className: "mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2DAEE] bg-white p-2.5 shadow-[0_6px_20px_-8px_rgba(51,0,102,0.1)]",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "flex min-w-[220px] flex-1 items-center gap-3 sm:flex-initial sm:basis-[340px]",
										children: [/* @__PURE__ */ jsx("label", {
											htmlFor: "landing-search",
											className: "sr-only",
											children: "Search student services"
										}), /* @__PURE__ */ jsxs("div", {
											className: "relative flex-1",
											children: [/* @__PURE__ */ jsx(Search, {
												"aria-hidden": "true",
												className: "pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#65577B]"
											}), /* @__PURE__ */ jsx("input", {
												id: "landing-search",
												type: "search",
												value: searchTerm,
												onChange: (e) => setSearchTerm(e.target.value),
												placeholder: "Search student services...",
												className: "h-10 w-full rounded-lg border border-[#E2DAEE] bg-[#FAF9FC] pr-3 pl-9 text-[13.5px] text-[#14111D] placeholder-[#65577B] transition-colors focus:border-[#330066] focus:bg-white focus:outline-none"
											})]
										})]
									}),
									/* @__PURE__ */ jsxs("div", {
										role: "group",
										"aria-label": "Campus scope filter",
										className: "inline-flex rounded-lg border border-[#E2DAEE] bg-[#F2EFF7] p-0.5",
										children: [/* @__PURE__ */ jsxs("button", {
											type: "button",
											onClick: () => setCampusScope("local"),
											"aria-pressed": campusScope === "local",
											className: `cursor-pointer rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${campusScope === "local" ? "bg-[#330066] text-white" : "text-[#4B3D60] hover:text-[#330066]"}`,
											children: ["My Campus: ", homeCampusLabel]
										}), /* @__PURE__ */ jsx("button", {
											type: "button",
											onClick: () => setCampusScope("all"),
											"aria-pressed": campusScope === "all",
											className: `cursor-pointer rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${campusScope === "all" ? "bg-[#330066] text-white" : "text-[#4B3D60] hover:text-[#330066]"}`,
											children: "All 34 Campuses"
										})]
									}),
									/* @__PURE__ */ jsx("div", {
										role: "group",
										"aria-label": "Skill category tags",
										className: "flex flex-wrap items-center gap-1.5",
										children: tags.map((t) => {
											const active = selectedTag === t.name;
											return /* @__PURE__ */ jsx("button", {
												type: "button",
												onClick: () => setSelectedTag((prev) => prev === t.name ? "" : t.name),
												"aria-pressed": active,
												className: `cursor-pointer rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${active ? "border-[#330066] bg-[#330066] text-white" : "border-[#E2DAEE] bg-white text-[#1B112B] hover:border-[#330066] hover:text-[#330066]"}`,
												children: t.name
											}, t.tagId);
										})
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								id: "pinboard-wall",
								className: "pinboard-settle mt-7",
								children: [visibleGigs.length === 0 ? /* @__PURE__ */ jsxs("div", {
									className: "flyer-paper mx-auto max-w-xl p-8 text-center",
									children: [
										/* @__PURE__ */ jsx("span", {
											"aria-hidden": "true",
											className: "tape-pin-left"
										}),
										/* @__PURE__ */ jsx("span", {
											"aria-hidden": "true",
											className: "tape-pin-right"
										}),
										/* @__PURE__ */ jsx("p", {
											className: "font-display text-xl font-bold text-[#330066]",
											children: "No pinned flyers match this filter yet"
										}),
										/* @__PURE__ */ jsx("p", {
											className: "mt-2 text-sm text-[#4B3D60]",
											children: "Switch back to All 34 Campuses or clear your keyword filter to browse every verified UiTM student listing."
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "mt-5 flex flex-wrap justify-center gap-3",
											children: [/* @__PURE__ */ jsx("button", {
												type: "button",
												onClick: resetFilters,
												className: "cursor-pointer rounded-full bg-[#330066] px-5 py-2 text-xs font-semibold text-white",
												children: "Reset Pinboard Filters"
											}), /* @__PURE__ */ jsx(Link, {
												to: "/marketplace",
												search: {
													search: "",
													campus: "all",
													tag: "",
													page: 1
												},
												className: "rounded-full border border-[#330066] bg-white px-5 py-2 text-xs font-semibold text-[#330066]",
												children: "Open Full Marketplace"
											})]
										})
									]
								}) : /* @__PURE__ */ jsx("div", {
									className: `grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-6 lg:grid-cols-4 ${isFetching ? "opacity-80 transition-opacity" : ""}`,
									children: visibleGigs.map((gig, idx) => /* @__PURE__ */ jsx("div", {
										className: idx % 2 === 1 ? "lg:mt-2" : "lg:mt-0",
										children: /* @__PURE__ */ jsx(FlyerCard, { gig })
									}, gig.gigId))
								}), isFiltered && filteredResult && filteredResult.total > 4 && /* @__PURE__ */ jsx("div", {
									className: "mt-5 flex justify-end",
									children: /* @__PURE__ */ jsxs(Link, {
										to: "/marketplace",
										search: {
											search: searchTerm.trim(),
											campus: campusScope === "local" ? homeCampusLabel : "all",
											tag: selectedTag,
											page: 1
										},
										className: "inline-flex items-center gap-1.5 text-xs font-bold text-[#330066] underline decoration-[#B89200] decoration-2 underline-offset-4",
										children: [
											"View all ",
											filteredResult.total,
											" matching listings in Marketplace",
											/* @__PURE__ */ jsx(ArrowRight, { className: "h-3.5 w-3.5" })
										]
									})
								})]
							}, `${campusScope}-${selectedTag}`)
						]
					}),
					/* @__PURE__ */ jsxs("section", {
						className: "mx-auto max-w-[1344px] px-4 py-14 sm:px-6 lg:px-10",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "flex flex-col justify-between gap-4 md:flex-row md:items-end",
								children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
									className: "font-display text-2xl font-bold tracking-tight text-[#330066] sm:text-3xl",
									children: "On-Platform Order Workflow"
								}), /* @__PURE__ */ jsx("p", {
									className: "mt-2 max-w-2xl text-sm text-[#4B3D60]",
									children: "Every hire stays inside UiTM STEP from verified student sign-in through delivery and review — priced in MYR (RM) with clear accountability at each step."
								})] }), /* @__PURE__ */ jsxs(Link, {
									to: "/marketplace",
									search: {
										search: "",
										campus: void 0,
										tag: "",
										page: 1
									},
									className: "inline-flex items-center gap-2 self-start rounded-full bg-[#330066] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#24004A]",
									children: ["Browse Full Marketplace", /* @__PURE__ */ jsx(ArrowRight, { className: "h-3.5 w-3.5" })]
								})]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "flyer-paper mt-8 overflow-hidden",
								children: /* @__PURE__ */ jsx("div", {
									className: "grid divide-y divide-[#E5DFEF] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4",
									children: ORDER_STAGES.map((stage, idx) => /* @__PURE__ */ jsxs("div", {
										className: `flex flex-col justify-between p-6 ${idx >= 2 ? "sm:border-t sm:border-[#E5DFEF] lg:border-t-0" : ""}`,
										children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
											className: "font-display text-lg font-bold text-[#14111D]",
											children: stage.title
										}), /* @__PURE__ */ jsx("p", {
											className: "mt-2 text-[13px] leading-relaxed text-[#4B3D60]",
											children: stage.body
										})] }), /* @__PURE__ */ jsx("div", {
											className: "mt-5 border-t border-dashed border-[#D7CDE6] pt-3 font-mono text-[11px] font-bold tracking-wider text-[#330066]",
											children: stage.badge
										})]
									}, stage.badge))
								})
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mt-10 flex flex-col justify-between gap-6 rounded-xl border border-[#E2DAEE] bg-white p-6 sm:flex-row sm:items-center sm:p-8",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "flex items-start gap-4",
									children: [/* @__PURE__ */ jsx("div", {
										className: "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F2EFF7] text-[#330066]",
										children: /* @__PURE__ */ jsx(ShieldCheck, { className: "h-6 w-6" })
									}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
										className: "font-display text-lg font-bold text-[#330066]",
										children: "Built exclusively for verified UiTM students"
									}), /* @__PURE__ */ jsxs("p", {
										className: "mt-1 max-w-2xl text-xs leading-relaxed text-[#4B3D60]",
										children: [
											"Every buyer and seller account requires a 10-digit",
											" ",
											/* @__PURE__ */ jsx("span", {
												className: "font-mono font-semibold text-[#330066]",
												children: "@student.uitm.edu.my"
											}),
											" ",
											"email. Offer your own skills from your campus or hire peers across Malaysia from one dual-role workspace."
										]
									})] })]
								}), /* @__PURE__ */ jsxs("div", {
									className: "flex shrink-0 flex-wrap gap-3",
									children: [/* @__PURE__ */ jsx(Link, {
										to: "/register",
										className: "rounded-full bg-[#FFD700] px-5 py-2.5 text-xs font-bold text-[#330066] transition-colors hover:bg-[#F0C800]",
										children: "Verify Student Email"
									}), /* @__PURE__ */ jsx(Link, {
										to: "/guides",
										className: "rounded-full border border-[#330066] bg-white px-5 py-2.5 text-xs font-semibold text-[#330066] transition-colors hover:bg-[#F2EFF7]",
										children: "Read Student Guides"
									})]
								})]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ jsx(Footer, {})
		]
	});
}
export { LandingPage as component };
