import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { useState } from "react";
import { n as Footer, t as Navbar } from "./Navbar-C98MClU9.js";
import { o as formatRm, u as shortCampusName } from "./uitm-Bz8psKgy.js";
import { c as Route, l as getDashboardData } from "./router-BR9-dhBM.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/routes/dashboard.tsx?tsr-split=component
var columnHelper = createColumnHelper();
var orderColumns = [
	columnHelper.accessor("orderId", {
		header: "Order",
		cell: (info) => /* @__PURE__ */ jsxs("span", {
			className: "font-mono text-xs font-bold text-[#330066] tabular-nums",
			children: ["#", info.getValue()]
		})
	}),
	columnHelper.accessor("gigTitle", {
		header: "Service",
		cell: (info) => /* @__PURE__ */ jsx(Link, {
			to: "/gigs/$gigId",
			params: { gigId: String(info.row.original.gigId) },
			className: "font-semibold text-[#1B112B] hover:text-[#330066] hover:underline",
			children: info.getValue()
		})
	}),
	columnHelper.accessor("counterpartyName", {
		header: "Peer",
		cell: (info) => /* @__PURE__ */ jsxs("span", {
			className: "text-xs text-[#4B3D60]",
			children: [
				info.getValue(),
				" · ",
				info.row.original.counterpartyCampus
			]
		})
	}),
	columnHelper.accessor("status", {
		header: "Stage",
		cell: (info) => /* @__PURE__ */ jsx("span", {
			className: "inline-block border border-[#DCD3EC] bg-[#F2EFF7] px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-[#330066]",
			children: info.getValue()
		})
	}),
	columnHelper.accessor("price", {
		header: "Amount",
		cell: (info) => /* @__PURE__ */ jsx("span", {
			className: "font-mono font-bold text-[#1B112B] tabular-nums",
			children: formatRm(info.getValue())
		})
	})
];
function OrdersTable({ rows }) {
	const table = useReactTable({
		data: rows,
		columns: orderColumns,
		getCoreRowModel: getCoreRowModel()
	});
	if (rows.length === 0) return /* @__PURE__ */ jsx("div", {
		className: "border border-dashed border-[#DCD3EC] bg-white p-8 text-center text-sm text-[#4B3D60]",
		children: "No orders recorded in this workspace mode yet."
	});
	return /* @__PURE__ */ jsx("div", {
		className: "overflow-x-auto border border-[#DCD3EC] bg-white",
		children: /* @__PURE__ */ jsxs("table", {
			className: "w-full border-collapse text-left text-sm",
			children: [/* @__PURE__ */ jsx("thead", {
				className: "border-b border-[#DCD3EC] bg-[#F2EFF7] text-xs font-bold uppercase tracking-wider text-[#330066]",
				children: table.getHeaderGroups().map((hg) => /* @__PURE__ */ jsx("tr", { children: hg.headers.map((header) => /* @__PURE__ */ jsx("th", {
					className: "px-4 py-3",
					children: flexRender(header.column.columnDef.header, header.getContext())
				}, header.id)) }, hg.id))
			}), /* @__PURE__ */ jsx("tbody", {
				className: "divide-y divide-[#DCD3EC]",
				children: table.getRowModel().rows.map((row) => /* @__PURE__ */ jsx("tr", {
					className: "hover:bg-[#F8F6FC]",
					children: row.getVisibleCells().map((cell) => /* @__PURE__ */ jsx("td", {
						className: "px-4 py-3",
						children: flexRender(cell.column.columnDef.cell, cell.getContext())
					}, cell.id))
				}, row.id))
			})]
		})
	});
}
function DashboardPage() {
	const { currentUser } = Route.useRouteContext();
	const { data } = useSuspenseQuery({
		queryKey: ["dashboard-data"],
		queryFn: () => getDashboardData()
	});
	const [mode, setMode] = useState("buying");
	if (!data.authenticated) return /* @__PURE__ */ jsxs("div", {
		className: "min-h-screen bg-[#F2EFF7] text-[#1B112B]",
		children: [
			/* @__PURE__ */ jsx(Navbar, { currentUser }),
			/* @__PURE__ */ jsx("main", {
				className: "mx-auto max-w-2xl px-4 py-16",
				children: /* @__PURE__ */ jsxs("div", {
					className: "border border-[#DCD3EC] bg-white p-8",
					children: [
						/* @__PURE__ */ jsx("h1", {
							className: "text-2xl font-extrabold text-[#330066]",
							children: "Student Workspace"
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "mt-2 text-sm text-[#4B3D60]",
							children: [
								"Sign in with your verified ",
								/* @__PURE__ */ jsx("span", {
									className: "font-mono",
									children: "@student.uitm.edu.my"
								}),
								" ",
								"account to view your buying hires, seller orders, and listings."
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mt-6 flex gap-3",
							children: [/* @__PURE__ */ jsx(Link, {
								to: "/login",
								className: "bg-[#330066] px-5 py-2.5 text-sm font-bold text-white",
								children: "Sign In"
							}), /* @__PURE__ */ jsx(Link, {
								to: "/register",
								className: "border border-[#330066] px-5 py-2.5 text-sm font-bold text-[#330066]",
								children: "Register Student ID"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ jsx(Footer, {})
		]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "pinboard-surface flex min-h-screen flex-col text-[#14111D]",
		children: [
			/* @__PURE__ */ jsx(Navbar, { currentUser }),
			/* @__PURE__ */ jsxs("main", {
				className: "mx-auto w-full max-w-[1344px] flex-1 px-4 py-8 sm:px-6 lg:px-10",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "flex flex-col justify-between gap-4 border-b border-[#E2DAEE] pb-6 md:flex-row md:items-end",
						children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("h1", {
							className: "font-display text-3xl font-bold text-[#330066]",
							children: [data.user.name, " · Workspace"]
						}), /* @__PURE__ */ jsxs("p", {
							className: "mt-1 font-mono text-xs text-[#4B3D60]",
							children: [
								"ID ",
								data.user.studentId,
								" · ",
								shortCampusName(data.user.campus),
								" ·",
								" ",
								data.myGigs.length,
								" active listings"
							]
						})] }), /* @__PURE__ */ jsxs("div", {
							className: "inline-flex border border-[#330066] bg-white p-1",
							children: [/* @__PURE__ */ jsxs("button", {
								type: "button",
								onClick: () => setMode("buying"),
								className: `cursor-pointer px-4 py-2 text-xs font-bold ${mode === "buying" ? "bg-[#330066] text-white" : "text-[#330066] hover:bg-[#F2EFF7]"}`,
								children: [
									"Buying (",
									data.buyingOrders.length,
									")"
								]
							}), /* @__PURE__ */ jsxs("button", {
								type: "button",
								onClick: () => setMode("selling"),
								className: `cursor-pointer px-4 py-2 text-xs font-bold ${mode === "selling" ? "bg-[#330066] text-white" : "text-[#330066] hover:bg-[#F2EFF7]"}`,
								children: [
									"Selling (",
									data.sellingOrders.length,
									")"
								]
							})]
						})]
					}),
					/* @__PURE__ */ jsx("section", {
						className: "mt-6",
						children: /* @__PURE__ */ jsx(OrdersTable, { rows: mode === "buying" ? data.buyingOrders : data.sellingOrders })
					}),
					/* @__PURE__ */ jsxs("section", {
						className: "mt-10",
						children: [/* @__PURE__ */ jsxs("h2", {
							className: "text-xl font-bold text-[#330066]",
							children: [
								"Your Pinned Gigs (",
								data.myGigs.length,
								")"
							]
						}), /* @__PURE__ */ jsx("div", {
							className: "mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4",
							children: data.myGigs.map((g) => /* @__PURE__ */ jsxs(Link, {
								to: "/gigs/$gigId",
								params: { gigId: String(g.gigId) },
								className: "border border-[#DCD3EC] bg-white p-4 hover:border-[#330066]",
								children: [
									/* @__PURE__ */ jsx("div", {
										className: "text-xs font-semibold text-[#4B3D60]",
										children: g.category
									}),
									/* @__PURE__ */ jsx("div", {
										className: "mt-1 font-bold text-[#1B112B]",
										children: g.title
									}),
									/* @__PURE__ */ jsx("div", {
										className: "mt-3 font-mono text-sm font-bold text-[#330066] tabular-nums",
										children: formatRm(g.price)
									})
								]
							}, g.gigId))
						})]
					})
				]
			}),
			/* @__PURE__ */ jsx(Footer, {})
		]
	});
}
export { DashboardPage as component };
