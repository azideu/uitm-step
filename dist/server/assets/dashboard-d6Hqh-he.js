import { c as users, i as orders, l as createServerRpc, r as gigs, t as getDb } from "./db-B0iHFhK5.js";
import { t as createServerFn } from "../server.js";
import { desc, eq } from "drizzle-orm";
import { u as shortCampusName } from "./uitm-Bz8psKgy.js";
import { t as getCurrentUser } from "./auth-3x7KSHs6.js";
// src/server/dashboard.ts?tss-serverfn-split
var getDashboardData_createServerFn_handler = createServerRpc({
	id: "fa2b8435f5f97d4a45a4b05b603dd2d365ce644168b243ee30e3d25572d06f4f",
	name: "getDashboardData",
	filename: "src/server/dashboard.ts"
}, (opts) => getDashboardData.__executeServer(opts));
var getDashboardData = createServerFn({ method: "GET" }).handler(getDashboardData_createServerFn_handler, async () => {
	const user = await getCurrentUser();
	if (!user) return { authenticated: false };
	const db = await getDb();
	const buyingRaw = await db.select({
		orderId: orders.orderId,
		gigId: gigs.gigId,
		gigTitle: gigs.title,
		price: gigs.price,
		status: orders.status,
		sellerName: users.name,
		sellerCampus: users.campus,
		createdAt: orders.createdAt
	}).from(orders).innerJoin(gigs, eq(orders.gigId, gigs.gigId)).innerJoin(users, eq(gigs.sellerId, users.userId)).where(eq(orders.buyerId, user.userId)).orderBy(desc(orders.createdAt));
	const sellingRaw = await db.select({
		orderId: orders.orderId,
		gigId: gigs.gigId,
		gigTitle: gigs.title,
		price: gigs.price,
		status: orders.status,
		buyerName: users.name,
		buyerCampus: users.campus,
		createdAt: orders.createdAt
	}).from(orders).innerJoin(gigs, eq(orders.gigId, gigs.gigId)).innerJoin(users, eq(orders.buyerId, users.userId)).where(eq(gigs.sellerId, user.userId)).orderBy(desc(orders.createdAt));
	const myGigsRaw = await db.select({
		gigId: gigs.gigId,
		title: gigs.title,
		category: gigs.category,
		price: gigs.price,
		status: gigs.status,
		createdAt: gigs.createdAt
	}).from(gigs).where(eq(gigs.sellerId, user.userId)).orderBy(desc(gigs.createdAt));
	return {
		authenticated: true,
		user,
		buyingOrders: buyingRaw.map((r) => ({
			orderId: r.orderId,
			gigId: r.gigId,
			gigTitle: r.gigTitle,
			price: Number.parseFloat(r.price),
			status: r.status,
			counterpartyName: r.sellerName,
			counterpartyCampus: shortCampusName(r.sellerCampus),
			createdAt: r.createdAt.toISOString()
		})),
		sellingOrders: sellingRaw.map((r) => ({
			orderId: r.orderId,
			gigId: r.gigId,
			gigTitle: r.gigTitle,
			price: Number.parseFloat(r.price),
			status: r.status,
			counterpartyName: r.buyerName,
			counterpartyCampus: shortCampusName(r.buyerCampus),
			createdAt: r.createdAt.toISOString()
		})),
		myGigs: myGigsRaw.map((g) => ({
			gigId: g.gigId,
			title: g.title,
			category: g.category,
			price: Number.parseFloat(g.price),
			status: g.status,
			createdAt: g.createdAt.toISOString()
		}))
	};
});
export { getDashboardData_createServerFn_handler };
