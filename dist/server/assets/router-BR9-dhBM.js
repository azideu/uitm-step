import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { QueryClient } from "@tanstack/react-query";
import { HeadContent, Link, Outlet, Scripts, createFileRoute, createRootRouteWithContext, createRouter, lazyRouteComponent } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { n as CANONICAL_FULL_NAME } from "./uitm-Bz8psKgy.js";
import { o as createSsrRpc, t as getCurrentUser } from "./auth-3x7KSHs6.js";
import { jsx, jsxs } from "react/jsx-runtime";
import { t as createServerFn } from "../server.js";
import { z } from "zod";
// src/styles/app.css?url
var app_default = "/assets/app-Tb2kMtBi.css";
// src/routes/__root.tsx
var Route$8 = createRootRouteWithContext()({
	beforeLoad: async () => {
		return { currentUser: await getCurrentUser() };
	},
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: CANONICAL_FULL_NAME },
			{
				name: "theme-color",
				content: "#330066"
			}
		],
		links: [{
			rel: "stylesheet",
			href: app_default
		}, {
			rel: "icon",
			type: "image/svg+xml",
			href: "/images/STEP.svg"
		}]
	}),
	notFoundComponent: () => /* @__PURE__ */ jsx("main", {
		className: "mx-auto max-w-3xl px-4 py-16",
		children: /* @__PURE__ */ jsxs("div", {
			className: "border border-[#DCD3EC] bg-white p-8",
			children: [
				/* @__PURE__ */ jsx("h1", {
					className: "text-2xl font-bold text-[#330066]",
					children: "Notice not found on this board"
				}),
				/* @__PURE__ */ jsx("p", {
					className: "mt-2 text-sm text-[#4B3D60]",
					children: "The campus listing or route you opened does not exist."
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mt-6 flex gap-3",
					children: [/* @__PURE__ */ jsx(Link, {
						to: "/",
						className: "bg-[#330066] px-4 py-2 text-sm font-semibold text-white",
						children: "Back to Pinboard"
					}), /* @__PURE__ */ jsx(Link, {
						to: "/marketplace",
						search: {
							search: "",
							campus: void 0,
							tag: "",
							page: 1
						},
						className: "border border-[#330066] px-4 py-2 text-sm font-semibold text-[#330066]",
						children: "Open Marketplace"
					})]
				})
			]
		})
	}),
	component: RootDocument
});
function RootDocument() {
	return /* @__PURE__ */ jsxs("html", {
		lang: "en",
		children: [/* @__PURE__ */ jsx("head", { children: /* @__PURE__ */ jsx(HeadContent, {}) }), /* @__PURE__ */ jsxs("body", {
			className: "min-h-screen bg-[#F2EFF7] text-[#1B112B]",
			children: [/* @__PURE__ */ jsx(Outlet, {}), /* @__PURE__ */ jsx(Scripts, {})]
		})]
	});
}
// src/server/marketplace.ts
var listGigsSchema = z.object({
	search: z.string().optional().default(""),
	campus: z.string().optional(),
	tag: z.string().optional().default(""),
	page: z.number().int().min(1).optional().default(1),
	limit: z.number().int().min(1).max(48).optional().default(12)
});
var listGigs = createServerFn({ method: "GET" }).validator(listGigsSchema).handler(createSsrRpc("5fe5c210d3b17dda838c48b5fb5d21dab942917db4dd0df0ccfe3cec61f87886"));
var getFeaturedGigs = createServerFn({ method: "GET" }).handler(createSsrRpc("8515e31aa857cdc1cbc10bc52b0646af282978567173ac2a228311e2cf4c84fa"));
var listTags = createServerFn({ method: "GET" }).handler(createSsrRpc("67f1b6f294e7ef505d569070446b32f22e3ba231882de2ac6b39bc0f047ce37c"));
var getCampusDirectory = createServerFn({ method: "GET" }).handler(createSsrRpc("5b51d3d1df593445ba90b1a7a04ae0e8b9638fcc9889a0acaccba87a5986a59f"));
var getGigById = createServerFn({ method: "GET" }).validator(z.object({ gigId: z.number().int().positive() })).handler(createSsrRpc("9141d00285953175bad0576b23c91814e8688007a9cc2c2c1cfaf972f3554876"));
var createOrderForGig = createServerFn({ method: "POST" }).validator(z.object({ gigId: z.number().int().positive() })).handler(createSsrRpc("ddf808e505319711b2becf0772040fbb0c89b3aee550e23f9e8fbbdfb778ba8f"));
// src/routes/index.tsx
var $$splitComponentImporter$7 = () => import("./routes-DtnB7CZx.js");
var Route$7 = createFileRoute("/")({
	loader: async ({ context }) => {
		await Promise.all([
			context.queryClient.ensureQueryData({
				queryKey: ["featured-gigs"],
				queryFn: () => getFeaturedGigs()
			}),
			context.queryClient.ensureQueryData({
				queryKey: ["tags"],
				queryFn: () => listTags()
			}),
			context.queryClient.ensureQueryData({
				queryKey: ["campus-directory"],
				queryFn: () => getCampusDirectory()
			})
		]);
	},
	component: lazyRouteComponent($$splitComponentImporter$7, "component")
});
// src/server/dashboard.ts
var getDashboardData = createServerFn({ method: "GET" }).handler(createSsrRpc("fa2b8435f5f97d4a45a4b05b603dd2d365ce644168b243ee30e3d25572d06f4f"));
// src/routes/dashboard.tsx
var $$splitComponentImporter$6 = () => import("./dashboard-BkfCxsEB.js");
var Route$6 = createFileRoute("/dashboard")({
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData({
			queryKey: ["dashboard-data"],
			queryFn: () => getDashboardData()
		});
	},
	component: lazyRouteComponent($$splitComponentImporter$6, "component")
});
// src/routes/guides.tsx
var $$splitComponentImporter$5 = () => import("./guides-NMHDhUs8.js");
var Route$5 = createFileRoute("/guides")({ component: lazyRouteComponent($$splitComponentImporter$5, "component") });
// src/routes/how-it-works.tsx
var $$splitComponentImporter$4 = () => import("./how-it-works-BWvnw_FW.js");
var Route$4 = createFileRoute("/how-it-works")({ component: lazyRouteComponent($$splitComponentImporter$4, "component") });
// src/routes/login.tsx
var $$splitComponentImporter$3 = () => import("./login-CeGP4jwb.js");
var Route$3 = createFileRoute("/login")({ component: lazyRouteComponent($$splitComponentImporter$3, "component") });
// src/routes/marketplace.tsx
var $$splitComponentImporter$2 = () => import("./marketplace-BD9kanxy.js");
var marketplaceSearchSchema = z.object({
	search: z.string().optional(),
	campus: z.string().optional(),
	tag: z.string().optional(),
	page: z.coerce.number().int().min(1).optional()
});
var Route$2 = createFileRoute("/marketplace")({
	validateSearch: (search) => marketplaceSearchSchema.parse(search),
	loaderDeps: ({ search }) => ({
		search: search.search ?? "",
		campus: search.campus,
		tag: search.tag ?? "",
		page: search.page ?? 1
	}),
	loader: async ({ context, deps }) => {
		await Promise.all([context.queryClient.ensureQueryData({
			queryKey: ["gigs", deps],
			queryFn: () => listGigs({ data: deps })
		}), context.queryClient.ensureQueryData({
			queryKey: ["tags"],
			queryFn: () => listTags()
		})]);
	},
	pendingComponent: MarketplacePending,
	component: lazyRouteComponent($$splitComponentImporter$2, "component")
});
function MarketplacePending() {
	return /* @__PURE__ */ jsxs("div", {
		className: "pinboard-surface min-h-screen text-[#14111D]",
		children: [/* @__PURE__ */ jsx("div", { className: "h-[76px] border-b border-[#E5DFEF] bg-white" }), /* @__PURE__ */ jsxs("main", {
			className: "mx-auto max-w-[1344px] px-4 py-8 sm:px-6 lg:px-10",
			children: [/* @__PURE__ */ jsx("div", { className: "h-16 rounded-xl border border-[#E2DAEE] bg-white" }), /* @__PURE__ */ jsx("div", {
				className: "mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-4",
				children: Array.from({ length: 8 }).map((_, idx) => /* @__PURE__ */ jsxs("div", {
					className: "h-[340px] animate-pulse rounded-xl border border-[#E5DFEF] bg-white p-4",
					children: [
						/* @__PURE__ */ jsx("div", { className: "aspect-[262/184] rounded-lg bg-[#EAE3F4]" }),
						/* @__PURE__ */ jsx("div", { className: "mt-4 h-5 w-32 rounded bg-[#EAE3F4]" }),
						/* @__PURE__ */ jsx("div", { className: "mt-3 h-6 w-3/4 rounded bg-[#EAE3F4]" }),
						/* @__PURE__ */ jsx("div", { className: "mt-2 h-4 w-full rounded bg-[#F2EFF7]" })
					]
				}, idx))
			})]
		})]
	});
}
// src/routes/register.tsx
var $$splitComponentImporter$1 = () => import("./register-CkEkciM0.js");
var Route$1 = createFileRoute("/register")({ component: lazyRouteComponent($$splitComponentImporter$1, "component") });
// src/routes/gigs.$gigId.tsx
var $$splitComponentImporter = () => import("./gigs._gigId-DozZXvin.js");
var Route = createFileRoute("/gigs/$gigId")({
	loader: async ({ context, params }) => {
		const gigId = Number(params.gigId);
		if (!Number.isInteger(gigId) || gigId <= 0) return;
		await context.queryClient.ensureQueryData({
			queryKey: ["gig", gigId],
			queryFn: () => getGigById({ data: { gigId } })
		});
	},
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
// src/routeTree.gen.ts
var rootRouteChildren = {
	IndexRoute: Route$7.update({
		id: "/",
		path: "/",
		getParentRoute: () => Route$8
	}),
	DashboardRoute: Route$6.update({
		id: "/dashboard",
		path: "/dashboard",
		getParentRoute: () => Route$8
	}),
	GuidesRoute: Route$5.update({
		id: "/guides",
		path: "/guides",
		getParentRoute: () => Route$8
	}),
	HowItWorksRoute: Route$4.update({
		id: "/how-it-works",
		path: "/how-it-works",
		getParentRoute: () => Route$8
	}),
	LoginRoute: Route$3.update({
		id: "/login",
		path: "/login",
		getParentRoute: () => Route$8
	}),
	MarketplaceRoute: Route$2.update({
		id: "/marketplace",
		path: "/marketplace",
		getParentRoute: () => Route$8
	}),
	RegisterRoute: Route$1.update({
		id: "/register",
		path: "/register",
		getParentRoute: () => Route$8
	}),
	GigsGigIdRoute: Route.update({
		id: "/gigs/$gigId",
		path: "/gigs/$gigId",
		getParentRoute: () => Route$8
	})
};
var routeTree = Route$8._addFileChildren(rootRouteChildren)._addFileTypes();
// src/router.tsx
var router_exports = /* @__PURE__ */ __exportAll({ getRouter: () => getRouter });
function getRouter() {
	const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 3e4 } } });
	const router = createRouter({
		routeTree,
		context: { queryClient },
		defaultPreload: "intent",
		scrollRestoration: true
	});
	setupRouterSsrQueryIntegration({
		router,
		queryClient
	});
	return router;
}
export { Route$3 as a, Route$6 as c, createOrderForGig as d, getCampusDirectory as f, listTags as g, getRouter, listGigs as h, Route$2 as i, getDashboardData as l, getGigById as m, Route as n, Route$4 as o, getFeaturedGigs as p, Route$1 as r, Route$5 as s, router_exports as t, Route$7 as u };
