// src/lib/uitm.ts
var CANONICAL_FULL_NAME = "UiTM STEP — Student Talent Empowerment Platform";
var SUPPORT_EMAIL = "support@step.uitm.edu.my";
(process.env.UITM_STUDENT_EMAIL_DOMAINS || "student.uitm.edu.my").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
var UITM_CAMPUSES = [
	{
		value: "UiTM Shah Alam",
		label: "Shah Alam",
		code: "SHA",
		state: "Selangor"
	},
	{
		value: "UiTM Kampus Puncak Alam",
		label: "Puncak Alam",
		code: "PAL",
		state: "Selangor"
	},
	{
		value: "UiTM Kampus Puncak Perdana",
		label: "Puncak Perdana",
		code: "PPD",
		state: "Selangor"
	},
	{
		value: "UiTM Kampus Hospital Sg Buloh",
		label: "Hospital Sg Buloh",
		code: "HSB",
		state: "Selangor"
	},
	{
		value: "UiTM Kampus Dengkil",
		label: "Dengkil",
		code: "DGK",
		state: "Selangor"
	},
	{
		value: "UiTM Kampus Selayang",
		label: "Selayang",
		code: "SLY",
		state: "Selangor"
	},
	{
		value: "UiTM Kampus Arau",
		label: "Arau",
		code: "ARA",
		state: "Perlis"
	},
	{
		value: "UiTM Kampus Sungai Petani",
		label: "Sungai Petani",
		code: "SPT",
		state: "Kedah"
	},
	{
		value: "UiTM Kampus Permatang Pauh",
		label: "Permatang Pauh",
		code: "PPH",
		state: "Pulau Pinang"
	},
	{
		value: "UiTM Kampus Bertam",
		label: "Bertam",
		code: "BTM",
		state: "Pulau Pinang"
	},
	{
		value: "UiTM Kampus Seri Iskandar",
		label: "Seri Iskandar",
		code: "SIK",
		state: "Perak"
	},
	{
		value: "UiTM Kampus Tapah",
		label: "Tapah",
		code: "TPH",
		state: "Perak"
	},
	{
		value: "UiTM Kampus Teluk Intan",
		label: "Teluk Intan",
		code: "TLI",
		state: "Perak"
	},
	{
		value: "UiTM Kampus Kuala Pilah Beting",
		label: "Kuala Pilah Beting",
		code: "KPB",
		state: "Negeri Sembilan"
	},
	{
		value: "UiTM Kampus Seremban 3",
		label: "Seremban 3",
		code: "SR3",
		state: "Negeri Sembilan"
	},
	{
		value: "UiTM Kampus Rembau",
		label: "Rembau",
		code: "RMB",
		state: "Negeri Sembilan"
	},
	{
		value: "UiTM Kampus Alor Gajah",
		label: "Alor Gajah",
		code: "ALG",
		state: "Melaka"
	},
	{
		value: "UiTM Kampus Bandaraya Melaka",
		label: "Bandaraya Melaka",
		code: "BMK",
		state: "Melaka"
	},
	{
		value: "UiTM Kampus Jasin",
		label: "Jasin",
		code: "JSN",
		state: "Melaka"
	},
	{
		value: "UiTM Kampus Segamat",
		label: "Segamat",
		code: "SGM",
		state: "Johor"
	},
	{
		value: "UiTM Kampus Pasir Gudang",
		label: "Pasir Gudang",
		code: "PGD",
		state: "Johor"
	},
	{
		value: "UiTM Kampus Jengka",
		label: "Jengka",
		code: "JGK",
		state: "Pahang"
	},
	{
		value: "UiTM Kampus Raub",
		label: "Raub",
		code: "RUB",
		state: "Pahang"
	},
	{
		value: "UiTM Kampus Kuantan",
		label: "Kuantan",
		code: "KTN",
		state: "Pahang"
	},
	{
		value: "UiTM Kampus Dungun",
		label: "Dungun",
		code: "DGN",
		state: "Terengganu"
	},
	{
		value: "UiTM Kampus Kuala Terengganu Cendering",
		label: "Kuala Terengganu Cendering",
		code: "KTC",
		state: "Terengganu"
	},
	{
		value: "UiTM Kampus Bukit Besi",
		label: "Bukit Besi",
		code: "BBS",
		state: "Terengganu"
	},
	{
		value: "UiTM Kampus Machang",
		label: "Machang",
		code: "MCH",
		state: "Kelantan"
	},
	{
		value: "UiTM Kampus Kota Bharu",
		label: "Kota Bharu",
		code: "KKB",
		state: "Kelantan"
	},
	{
		value: "UiTM Kampus Kota Kinabalu",
		label: "Kota Kinabalu",
		code: "KKN",
		state: "Sabah"
	},
	{
		value: "UiTM Kampus Tawau",
		label: "Tawau",
		code: "TWU",
		state: "Sabah"
	},
	{
		value: "UiTM Kampus Samarahan",
		label: "Samarahan",
		code: "SMR",
		state: "Sarawak"
	},
	{
		value: "UiTM Kampus Samarahan 2",
		label: "Samarahan 2",
		code: "SM2",
		state: "Sarawak"
	},
	{
		value: "UiTM Kampus Mukah",
		label: "Mukah",
		code: "MKH",
		state: "Sarawak"
	}
];
var CAMPUS_STATES = Array.from(new Set(UITM_CAMPUSES.map((c) => c.state)));
function shortCampusName(campus) {
	if (!campus) return "Shah Alam";
	return campus.replace(/^UiTM\s+(Kampus\s+)?/i, "").trim() || campus;
}
function getCampusCode(campus) {
	if (!campus) return "SHA";
	const short = shortCampusName(campus).toLowerCase();
	const found = UITM_CAMPUSES.find((c) => c.value.toLowerCase() === campus.toLowerCase() || c.label.toLowerCase() === short);
	if (found) return found.code;
	return short.slice(0, 3).toUpperCase();
}
function extractStudentId(email) {
	const normalized = email.trim().toLowerCase();
	const atIdx = normalized.indexOf("@");
	if (atIdx === -1) return null;
	const local = normalized.slice(0, atIdx);
	return /^\d{10}$/.test(local) ? local : null;
}
function isUitmStudentEmail(email) {
	const normalized = email.trim().toLowerCase();
	const atIdx = normalized.indexOf("@");
	if (atIdx === -1) return false;
	const local = normalized.slice(0, atIdx);
	const domain = normalized.slice(atIdx + 1);
	return /^\d{10}$/.test(local) && ["student.uitm.edu.my", "siswa.uitm.edu.my"].includes(domain);
}
function formatRm(amount) {
	const num = typeof amount === "string" ? Number.parseFloat(amount) : amount;
	if (!Number.isFinite(num)) return "RM 0";
	return Number.isInteger(num) ? `RM ${num}` : `RM ${num.toFixed(2)}`;
}
var FALLBACK_IMAGES_BY_CATEGORY = {
	programming: ["/images/cat_programming.jpg", "/images/hero_bg.jpg"],
	design: ["/images/cat_design.jpg", "/images/guide_portfolio.jpg"],
	video: ["/images/cat_video.jpg", "/images/cat_design.jpg"],
	writing: [
		"/images/cat_writing.jpg",
		"/images/guide_portfolio.jpg",
		"/images/guide_time.jpg"
	],
	tutor: ["/images/guide_time.jpg", "/images/hero_bg.jpg"]
};
function getTagFallbackImage(categoryOrTag, gigId = 0) {
	const key = categoryOrTag.toLowerCase();
	let pool = FALLBACK_IMAGES_BY_CATEGORY.tutor;
	if (key.includes("program") || key.includes("tech")) pool = FALLBACK_IMAGES_BY_CATEGORY.programming;
	else if (key.includes("design") || key.includes("creative")) pool = FALLBACK_IMAGES_BY_CATEGORY.design;
	else if (key.includes("video") || key.includes("sound")) pool = FALLBACK_IMAGES_BY_CATEGORY.video;
	else if (key.includes("writ") || key.includes("admin") || key.includes("career")) pool = FALLBACK_IMAGES_BY_CATEGORY.writing;
	return pool[Math.abs(gigId) % pool.length];
}
export { extractStudentId as a, getTagFallbackImage as c, UITM_CAMPUSES as i, isUitmStudentEmail as l, CANONICAL_FULL_NAME as n, formatRm as o, SUPPORT_EMAIL as r, getCampusCode as s, CAMPUS_STATES as t, shortCampusName as u };
