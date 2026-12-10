import { a as reviews, c as users, i as orders, l as createServerRpc, n as gigTags, r as gigs, s as tags, t as getDb } from "./db-B0iHFhK5.js";
import { t as createServerFn } from "../server.js";
import { and, asc, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { i as UITM_CAMPUSES, s as getCampusCode, u as shortCampusName } from "./uitm-Bz8psKgy.js";
import { t as getCurrentUser } from "./auth-3x7KSHs6.js";
// src/server/marketplace.ts?tss-serverfn-split
var listGigsSchema = z.object({
	search: z.string().optional().default(""),
	campus: z.string().optional(),
	tag: z.string().optional().default(""),
	page: z.number().int().min(1).optional().default(1),
	limit: z.number().int().min(1).max(48).optional().default(12)
});
async function queryGigs(opts) {
	const db = await getDb();
	const conditions = [eq(gigs.status, "active"), eq(users.role, "student")];
	if (opts.campusFilter === "local" && opts.userCampus) conditions.push(eq(users.campus, opts.userCampus));
	else if (opts.campusFilter && opts.campusFilter !== "all" && opts.campusFilter !== "local") {
		const shortTarget = shortCampusName(opts.campusFilter);
		conditions.push(or(eq(users.campus, opts.campusFilter), eq(users.campus, shortTarget), ilike(users.campus, `%${shortTarget}%`)));
	}
	const trimmedSearch = opts.search.trim();
	if (trimmedSearch) conditions.push(or(ilike(gigs.title, `%${trimmedSearch}%`), ilike(gigs.description, `%${trimmedSearch}%`), ilike(gigs.category, `%${trimmedSearch}%`)));
	let tagFilteredIds = null;
	if (opts.tag.trim()) {
		tagFilteredIds = (await db.select({ gigId: gigTags.gigId }).from(gigTags).innerJoin(tags, eq(gigTags.tagId, tags.tagId)).where(eq(tags.name, opts.tag.trim()))).map((r) => r.gigId);
		if (tagFilteredIds.length === 0) return {
			items: [],
			total: 0
		};
		conditions.push(inArray(gigs.gigId, tagFilteredIds));
	}
	const whereExpr = and(...conditions);
	const [{ total }] = await db.select({ total: count() }).from(gigs).innerJoin(users, eq(gigs.sellerId, users.userId)).where(whereExpr);
	const offset = (opts.page - 1) * opts.limit;
	const rows = await db.select({
		gigId: gigs.gigId,
		title: gigs.title,
		description: gigs.description,
		price: gigs.price,
		category: gigs.category,
		imageUrl: gigs.imageUrl,
		youtubeUrl: gigs.youtubeUrl,
		createdAt: gigs.createdAt,
		sellerId: users.userId,
		sellerName: users.name,
		sellerCampus: users.campus,
		sellerProfilePicture: users.profilePicture,
		avgRating: sql`COALESCE(AVG(${reviews.rating}), 0)`,
		reviewCount: sql`COUNT(${reviews.reviewId})::int`
	}).from(gigs).innerJoin(users, eq(gigs.sellerId, users.userId)).leftJoin(reviews, eq(gigs.gigId, reviews.gigId)).where(whereExpr).groupBy(gigs.gigId, users.userId, users.name, users.campus, users.profilePicture).orderBy(desc(gigs.createdAt), asc(gigs.gigId)).limit(opts.limit).offset(offset);
	const gigIds = rows.map((r) => r.gigId);
	const tagMap = /* @__PURE__ */ new Map();
	if (gigIds.length > 0) {
		const tagRows = await db.select({
			gigId: gigTags.gigId,
			tagName: tags.name
		}).from(gigTags).innerJoin(tags, eq(gigTags.tagId, tags.tagId)).where(inArray(gigTags.gigId, gigIds));
		for (const tr of tagRows) {
			const list = tagMap.get(tr.gigId) ?? [];
			list.push(tr.tagName);
			tagMap.set(tr.gigId, list);
		}
	}
	return {
		items: rows.map((r) => ({
			gigId: r.gigId,
			title: r.title,
			description: r.description,
			price: Number.parseFloat(r.price),
			category: r.category,
			imageUrl: r.imageUrl,
			youtubeUrl: r.youtubeUrl,
			createdAt: r.createdAt.toISOString(),
			sellerId: r.sellerId,
			sellerName: r.sellerName,
			sellerCampus: r.sellerCampus,
			sellerCampusShort: shortCampusName(r.sellerCampus),
			sellerCampusCode: getCampusCode(r.sellerCampus),
			sellerProfilePicture: r.sellerProfilePicture,
			avgRating: Number.parseFloat(r.avgRating || "0"),
			reviewCount: Number(r.reviewCount || 0),
			tags: tagMap.get(r.gigId) ?? []
		})),
		total: Number(total)
	};
}
var listGigs_createServerFn_handler = createServerRpc({
	id: "5fe5c210d3b17dda838c48b5fb5d21dab942917db4dd0df0ccfe3cec61f87886",
	name: "listGigs",
	filename: "src/server/marketplace.ts"
}, (opts) => listGigs.__executeServer(opts));
var listGigs = createServerFn({ method: "GET" }).validator(listGigsSchema).handler(listGigs_createServerFn_handler, async ({ data }) => {
	const user = await getCurrentUser();
	const campusExplicit = data.campus !== void 0 && data.campus !== "";
	let effectiveCampusScope = data.campus || (user ? "local" : "all");
	let didFallbackToAll = false;
	let result = await queryGigs({
		search: data.search,
		campusFilter: effectiveCampusScope,
		userCampus: user?.campus ?? null,
		tag: data.tag,
		page: data.page,
		limit: data.limit
	});
	if (effectiveCampusScope === "local" && !campusExplicit && user && result.total === 0) {
		effectiveCampusScope = "all";
		didFallbackToAll = true;
		result = await queryGigs({
			search: data.search,
			campusFilter: "all",
			userCampus: user.campus,
			tag: data.tag,
			page: data.page,
			limit: data.limit
		});
	}
	const totalPages = Math.max(1, Math.ceil(result.total / data.limit));
	return {
		items: result.items,
		total: result.total,
		page: data.page,
		totalPages,
		effectiveCampusScope,
		didFallbackToAll,
		userCampus: user?.campus ?? null,
		userCampusShort: user ? shortCampusName(user.campus) : null
	};
});
var getFeaturedGigs_createServerFn_handler = createServerRpc({
	id: "8515e31aa857cdc1cbc10bc52b0646af282978567173ac2a228311e2cf4c84fa",
	name: "getFeaturedGigs",
	filename: "src/server/marketplace.ts"
}, (opts) => getFeaturedGigs.__executeServer(opts));
var getFeaturedGigs = createServerFn({ method: "GET" }).handler(getFeaturedGigs_createServerFn_handler, async () => {
	const { items } = await queryGigs({
		search: "",
		campusFilter: "all",
		userCampus: null,
		tag: "",
		page: 1,
		limit: 27
	});
	const priorityTitles = [
		"Web Development Fixes",
		"Logo Design for FYP",
		"Calculus Tutoring",
		"Mobile App UI Design"
	];
	const featured = [];
	for (const title of priorityTitles) {
		const match = items.find((g) => g.title === title);
		if (match) featured.push(match);
	}
	for (const item of items) {
		if (featured.length >= 4) break;
		if (!featured.some((f) => f.gigId === item.gigId)) featured.push(item);
	}
	return featured;
});
var listTags_createServerFn_handler = createServerRpc({
	id: "67f1b6f294e7ef505d569070446b32f22e3ba231882de2ac6b39bc0f047ce37c",
	name: "listTags",
	filename: "src/server/marketplace.ts"
}, (opts) => listTags.__executeServer(opts));
var listTags = createServerFn({ method: "GET" }).handler(listTags_createServerFn_handler, async () => {
	return (await (await getDb()).select({
		tagId: tags.tagId,
		name: tags.name,
		gigCount: sql`COUNT(${gigTags.gigId})::int`
	}).from(tags).leftJoin(gigTags, eq(tags.tagId, gigTags.tagId)).groupBy(tags.tagId, tags.name).orderBy(asc(tags.name))).map((r) => ({
		tagId: r.tagId,
		name: r.name,
		gigCount: Number(r.gigCount || 0)
	}));
});
var getCampusDirectory_createServerFn_handler = createServerRpc({
	id: "5b51d3d1df593445ba90b1a7a04ae0e8b9638fcc9889a0acaccba87a5986a59f",
	name: "getCampusDirectory",
	filename: "src/server/marketplace.ts"
}, (opts) => getCampusDirectory.__executeServer(opts));
var getCampusDirectory = createServerFn({ method: "GET" }).handler(getCampusDirectory_createServerFn_handler, async () => {
	const rows = await (await getDb()).select({
		campus: users.campus,
		gigCount: sql`COUNT(${gigs.gigId})::int`
	}).from(gigs).innerJoin(users, eq(gigs.sellerId, users.userId)).where(and(eq(gigs.status, "active"), eq(users.role, "student"))).groupBy(users.campus);
	const countByLabel = /* @__PURE__ */ new Map();
	for (const row of rows) {
		const key = shortCampusName(row.campus).toLowerCase();
		countByLabel.set(key, (countByLabel.get(key) ?? 0) + Number(row.gigCount || 0));
	}
	return UITM_CAMPUSES.map((c) => ({
		...c,
		gigCount: countByLabel.get(c.label.toLowerCase()) ?? 0
	}));
});
var getGigById_createServerFn_handler = createServerRpc({
	id: "9141d00285953175bad0576b23c91814e8688007a9cc2c2c1cfaf972f3554876",
	name: "getGigById",
	filename: "src/server/marketplace.ts"
}, (opts) => getGigById.__executeServer(opts));
var getGigById = createServerFn({ method: "GET" }).validator(z.object({ gigId: z.number().int().positive() })).handler(getGigById_createServerFn_handler, async ({ data }) => {
	const db = await getDb();
	const gig = (await db.select({
		gigId: gigs.gigId,
		title: gigs.title,
		description: gigs.description,
		price: gigs.price,
		category: gigs.category,
		status: gigs.status,
		imageUrl: gigs.imageUrl,
		youtubeUrl: gigs.youtubeUrl,
		createdAt: gigs.createdAt,
		sellerId: users.userId,
		sellerName: users.name,
		sellerCampus: users.campus,
		sellerBio: users.bio,
		sellerProfilePicture: users.profilePicture
	}).from(gigs).innerJoin(users, eq(gigs.sellerId, users.userId)).where(eq(gigs.gigId, data.gigId)).limit(1))[0];
	if (!gig) return null;
	const tagRows = await db.select({ name: tags.name }).from(gigTags).innerJoin(tags, eq(gigTags.tagId, tags.tagId)).where(eq(gigTags.gigId, gig.gigId));
	const reviewRows = await db.select({
		reviewId: reviews.reviewId,
		rating: reviews.rating,
		reviewText: reviews.reviewText,
		createdAt: reviews.createdAt,
		buyerName: users.name,
		buyerCampus: users.campus
	}).from(reviews).innerJoin(users, eq(reviews.buyerId, users.userId)).where(eq(reviews.gigId, gig.gigId)).orderBy(desc(reviews.createdAt));
	const avgRating = reviewRows.length > 0 ? reviewRows.reduce((sum, r) => sum + r.rating, 0) / reviewRows.length : 0;
	return {
		gigId: gig.gigId,
		title: gig.title,
		description: gig.description,
		price: Number.parseFloat(gig.price),
		category: gig.category,
		status: gig.status,
		imageUrl: gig.imageUrl,
		youtubeUrl: gig.youtubeUrl,
		createdAt: gig.createdAt.toISOString(),
		sellerId: gig.sellerId,
		sellerName: gig.sellerName,
		sellerCampus: gig.sellerCampus,
		sellerCampusShort: shortCampusName(gig.sellerCampus),
		sellerCampusCode: getCampusCode(gig.sellerCampus),
		sellerBio: gig.sellerBio,
		sellerProfilePicture: gig.sellerProfilePicture,
		tags: tagRows.map((t) => t.name),
		avgRating,
		reviewCount: reviewRows.length,
		reviews: reviewRows.map((r) => ({
			reviewId: r.reviewId,
			rating: r.rating,
			reviewText: r.reviewText,
			createdAt: r.createdAt.toISOString(),
			buyerName: r.buyerName,
			buyerCampusShort: shortCampusName(r.buyerCampus)
		}))
	};
});
var createOrderForGig_createServerFn_handler = createServerRpc({
	id: "ddf808e505319711b2becf0772040fbb0c89b3aee550e23f9e8fbbdfb778ba8f",
	name: "createOrderForGig",
	filename: "src/server/marketplace.ts"
}, (opts) => createOrderForGig.__executeServer(opts));
var createOrderForGig = createServerFn({ method: "POST" }).validator(z.object({ gigId: z.number().int().positive() })).handler(createOrderForGig_createServerFn_handler, async ({ data }) => {
	const user = await getCurrentUser();
	if (!user) return {
		ok: false,
		error: "Sign in with your @student.uitm.edu.my account to place an order."
	};
	const db = await getDb();
	const [gig] = await db.select().from(gigs).where(eq(gigs.gigId, data.gigId)).limit(1);
	if (!gig) return {
		ok: false,
		error: "Listing not found."
	};
	if (gig.sellerId === user.userId) return {
		ok: false,
		error: "You cannot place an order on your own student listing."
	};
	if ((await db.select({ orderId: orders.orderId }).from(orders).where(and(eq(orders.buyerId, user.userId), eq(orders.gigId, gig.gigId), inArray(orders.status, [
		"pending",
		"paid",
		"delivered"
	]))).limit(1)).length > 0) return {
		ok: false,
		error: "You already have an active order for this gig."
	};
	const [created] = await db.insert(orders).values({
		buyerId: user.userId,
		gigId: gig.gigId,
		status: "pending"
	}).returning({ orderId: orders.orderId });
	return {
		ok: true,
		orderId: created.orderId
	};
});
export { createOrderForGig_createServerFn_handler, getCampusDirectory_createServerFn_handler, getFeaturedGigs_createServerFn_handler, getGigById_createServerFn_handler, listGigs_createServerFn_handler, listTags_createServerFn_handler };
