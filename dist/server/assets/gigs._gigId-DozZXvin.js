import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { n as Footer, t as Navbar } from "./Navbar-C98MClU9.js";
import { c as getTagFallbackImage, o as formatRm } from "./uitm-Bz8psKgy.js";
import { d as createOrderForGig, m as getGigById, n as Route } from "./router-BR9-dhBM.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/routes/gigs.$gigId.tsx?tsr-split=component
function GigDetailsPage() {
	const { gigId } = Route.useParams();
	const numericId = Number(gigId);
	const { currentUser } = Route.useRouteContext();
	const navigate = useNavigate();
	const { data: gig } = useSuspenseQuery({
		queryKey: ["gig", numericId],
		queryFn: () => getGigById({ data: { gigId: numericId } })
	});
	const orderMutation = useMutation({
		mutationFn: () => createOrderForGig({ data: { gigId: numericId } }),
		onSuccess: (res) => {
			if (res.ok) navigate({ to: "/dashboard" });
		}
	});
	if (!gig) return /* @__PURE__ */ jsxs("div", {
		className: "min-h-screen bg-[#F2EFF7] text-[#1B112B]",
		children: [
			/* @__PURE__ */ jsx(Navbar, { currentUser }),
			/* @__PURE__ */ jsx("main", {
				className: "mx-auto max-w-4xl px-4 py-16",
				children: /* @__PURE__ */ jsxs("div", {
					className: "border border-[#DCD3EC] bg-white p-8",
					children: [
						/* @__PURE__ */ jsx("h1", {
							className: "text-2xl font-bold text-[#330066]",
							children: "Listing unavailable"
						}),
						/* @__PURE__ */ jsx("p", {
							className: "mt-2 text-sm text-[#4B3D60]",
							children: "This student flyer could not be found."
						}),
						/* @__PURE__ */ jsx(Link, {
							to: "/marketplace",
							search: {
								search: "",
								campus: void 0,
								tag: "",
								page: 1
							},
							className: "mt-5 inline-block bg-[#330066] px-4 py-2 text-sm font-semibold text-white",
							children: "Return to Marketplace"
						})
					]
				})
			}),
			/* @__PURE__ */ jsx(Footer, {})
		]
	});
	const coverSrc = gig.imageUrl || getTagFallbackImage(gig.tags[0] || gig.category, gig.gigId);
	return /* @__PURE__ */ jsxs("div", {
		className: "pinboard-surface flex min-h-screen flex-col text-[#14111D]",
		children: [
			/* @__PURE__ */ jsx(Navbar, { currentUser }),
			/* @__PURE__ */ jsxs("main", {
				className: "mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 lg:px-10",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "mb-6 flex items-center gap-2 text-xs font-semibold text-[#4B3D60]",
					children: [
						/* @__PURE__ */ jsx(Link, {
							to: "/",
							className: "hover:text-[#330066]",
							children: "Pinboard"
						}),
						/* @__PURE__ */ jsx("span", { children: "/" }),
						/* @__PURE__ */ jsx(Link, {
							to: "/marketplace",
							search: {
								search: "",
								campus: void 0,
								tag: "",
								page: 1
							},
							className: "hover:text-[#330066]",
							children: "Marketplace"
						}),
						/* @__PURE__ */ jsx("span", { children: "/" }),
						/* @__PURE__ */ jsx("span", {
							className: "text-[#330066]",
							children: gig.title
						})
					]
				}), /* @__PURE__ */ jsxs("div", {
					className: "grid gap-8 lg:grid-cols-12",
					children: [/* @__PURE__ */ jsxs("section", {
						className: "flyer-paper p-6 lg:col-span-8",
						children: [
							/* @__PURE__ */ jsx("span", {
								"aria-hidden": "true",
								className: "tape-pin-left"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFEF] pb-4",
								children: [/* @__PURE__ */ jsxs("span", {
									className: "rounded border border-[#0B5E48]/45 bg-[#F1F8F5] px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-[#0B5E48]",
									children: ["VERIFIED · ", gig.sellerCampusShort.toUpperCase()]
								}), /* @__PURE__ */ jsx("div", {
									className: "flex flex-wrap gap-2",
									children: gig.tags.map((t) => /* @__PURE__ */ jsx(Link, {
										to: "/marketplace",
										search: {
											search: "",
											campus: void 0,
											tag: t,
											page: 1
										},
										className: "rounded-full border border-[#E2DAEE] bg-[#F2EFF7] px-3 py-1 text-xs font-semibold text-[#330066]",
										children: t
									}, t))
								})]
							}),
							/* @__PURE__ */ jsx("h1", {
								className: "font-display mt-5 text-3xl font-bold tracking-tight text-[#330066]",
								children: gig.title
							}),
							/* @__PURE__ */ jsx("img", {
								src: coverSrc,
								alt: gig.title,
								className: "mt-5 aspect-[16/9] w-full rounded-lg border border-[#E5DFEF] object-cover"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mt-6",
								children: [/* @__PURE__ */ jsx("h2", {
									className: "text-base font-bold text-[#330066]",
									children: "Service Brief"
								}), /* @__PURE__ */ jsx("p", {
									className: "mt-2 whitespace-pre-line text-sm leading-relaxed text-[#1B112B]",
									children: gig.description
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mt-8 border-t border-[#DCD3EC] pt-6",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ jsxs("h2", {
										className: "text-lg font-bold text-[#330066]",
										children: [
											"Student Reviews (",
											gig.reviewCount,
											")"
										]
									}), gig.reviewCount > 0 && /* @__PURE__ */ jsxs("span", {
										className: "font-mono text-sm font-bold text-[#330066] tabular-nums",
										children: [gig.avgRating.toFixed(1), " / 5.0"]
									})]
								}), gig.reviews.length === 0 ? /* @__PURE__ */ jsx("p", {
									className: "mt-3 text-sm text-[#4B3D60]",
									children: "No completed order reviews yet."
								}) : /* @__PURE__ */ jsx("ul", {
									className: "mt-4 divide-y divide-[#DCD3EC] border border-[#DCD3EC]",
									children: gig.reviews.map((rev) => /* @__PURE__ */ jsxs("li", {
										className: "p-4",
										children: [/* @__PURE__ */ jsxs("div", {
											className: "flex items-center justify-between text-xs",
											children: [/* @__PURE__ */ jsxs("span", {
												className: "font-bold text-[#1B112B]",
												children: [
													rev.buyerName,
													" · ",
													rev.buyerCampusShort
												]
											}), /* @__PURE__ */ jsxs("span", {
												className: "font-mono font-bold text-[#330066] tabular-nums",
												children: [rev.rating, ".0 / 5"]
											})]
										}), /* @__PURE__ */ jsx("p", {
											className: "mt-2 text-sm text-[#4B3D60]",
											children: rev.reviewText
										})]
									}, rev.reviewId))
								})]
							})
						]
					}), /* @__PURE__ */ jsxs("aside", {
						className: "space-y-5 lg:col-span-4",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "flyer-paper p-6",
							children: [
								/* @__PURE__ */ jsx("span", {
									"aria-hidden": "true",
									className: "tape-pin-right"
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "flex items-baseline justify-between border-b border-dashed border-[#D7CDE6] pb-4",
									children: [/* @__PURE__ */ jsx("span", {
										className: "text-xs font-semibold uppercase tracking-wider text-[#4B3D60]",
										children: "Service Rate"
									}), /* @__PURE__ */ jsx("span", {
										className: "font-mono text-3xl font-extrabold text-[#330066] tabular-nums",
										children: formatRm(gig.price)
									})]
								}),
								/* @__PURE__ */ jsxs("dl", {
									className: "mt-4 space-y-2.5 text-xs",
									children: [
										/* @__PURE__ */ jsxs("div", {
											className: "flex justify-between",
											children: [/* @__PURE__ */ jsx("dt", {
												className: "text-[#4B3D60]",
												children: "Student Seller"
											}), /* @__PURE__ */ jsx("dd", {
												className: "font-bold text-[#1B112B]",
												children: gig.sellerName
											})]
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "flex justify-between",
											children: [/* @__PURE__ */ jsx("dt", {
												className: "text-[#4B3D60]",
												children: "Campus Branch"
											}), /* @__PURE__ */ jsxs("dd", {
												className: "font-mono font-semibold text-[#330066]",
												children: [
													gig.sellerCampusShort,
													" (",
													gig.sellerCampusCode,
													")"
												]
											})]
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "flex justify-between",
											children: [/* @__PURE__ */ jsx("dt", {
												className: "text-[#4B3D60]",
												children: "Order Lifecycle"
											}), /* @__PURE__ */ jsx("dd", {
												className: "font-mono text-[#1B112B]",
												children: "Pending → Paid → Delivered → Complete"
											})]
										})
									]
								}),
								orderMutation.data && !orderMutation.data.ok && /* @__PURE__ */ jsx("p", {
									className: "mt-4 border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-800",
									children: orderMutation.data.error
								}),
								/* @__PURE__ */ jsx("div", {
									className: "mt-6 space-y-2.5",
									children: currentUser ? /* @__PURE__ */ jsx("button", {
										type: "button",
										disabled: orderMutation.isPending,
										onClick: () => orderMutation.mutate(),
										className: "w-full cursor-pointer bg-[#330066] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#25004D] disabled:opacity-60",
										children: orderMutation.isPending ? "Creating Order..." : `Hire Student · ${formatRm(gig.price)}`
									}) : /* @__PURE__ */ jsx(Link, {
										to: "/login",
										className: "block w-full bg-[#330066] px-4 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-[#25004D]",
										children: "Sign in with @student.uitm.edu.my to Hire"
									})
								})
							]
						}), gig.sellerBio && /* @__PURE__ */ jsxs("div", {
							className: "border border-[#DCD3EC] bg-white p-5",
							children: [/* @__PURE__ */ jsxs("h2", {
								className: "text-sm font-bold text-[#330066]",
								children: ["About ", gig.sellerName]
							}), /* @__PURE__ */ jsx("p", {
								className: "mt-2 text-xs leading-relaxed text-[#4B3D60]",
								children: gig.sellerBio
							})]
						})]
					})]
				})]
			}),
			/* @__PURE__ */ jsx(Footer, {})
		]
	});
}
export { GigDetailsPage as component };
