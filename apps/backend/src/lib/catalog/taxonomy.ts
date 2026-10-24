import type { CatalogRecord } from "./schema"

/**
 * Store taxonomy for the real catalog: product-type categories (ordered keyword rules on the English title, first match
 * wins, otherwise "Khác") and audience collections from the source "Department". Display only: the agent keeps using the
 * subset category in `metadata.ai_attributes`.
 * Rule-based on purpose (no model calls); see the distribution printed by `catalog:taxonomy`.
 */
type Node = { handle: string; name: string }
export type Placement = { top: Node; sub: Node | null }
type Rule = { top: Node; sub: Node | null; pattern: RegExp }

const w = (words: string) => new RegExp(`\\b(${words})\\b`, "i")
export const TOPS = {
  quanAo: { handle: "quan-ao", name: "Quần áo" }, giayDep: { handle: "giay-dep", name: "Giày dép" },
  tuiVi: { handle: "tui-vi", name: "Túi & ví" }, dongHo: { handle: "dong-ho", name: "Đồng hồ" },
  trangSuc: { handle: "trang-suc", name: "Trang sức" }, phuKien: { handle: "phu-kien", name: "Phụ kiện" },
  khac: { handle: "khac", name: "Khác" },
  // Fashion Product Images tree (model-worn adult apparel only): four groups, kept small so the agent's choices stay clear.
  ao: { handle: "ao", name: "Áo" }, quan: { handle: "quan", name: "Quần" },
  vayDam: { handle: "vay-dam", name: "Váy & đầm" }, truyenThong: { handle: "trang-phuc-truyen-thong", name: "Trang phục truyền thống" },
} as const
const sub = (handle: string, name: string): Node => ({ handle, name })

/** Checked in order on the English title (then the first two features); specific kinds come before generic ones. */
export const RULES: Rule[] = [
  // Non-fashion items that the subset filter let through (aprons, shoe care, labels, lanyards, uniform insignia).
  { top: TOPS.khac, sub: null, pattern: w("aprons?|labels?|dye|paint|spray|polish|lanyards?|brass|insignia|stickers?|shoe horns?|insoles?") },
  { top: TOPS.phuKien, sub: sub("kinh-mat", "Kính mát"), pattern: w("sunglasses|eyeglasses|goggles") },
  { top: TOPS.phuKien, sub: sub("ca-vat", "Cà vạt"), pattern: w("ties?|neckties?|bow ?ties?|tie clips?|tie bars?|cufflinks?") },
  { top: TOPS.dongHo, sub: null, pattern: w("watch(es)?|smartwatch") },
  // Jewellery before shoes: "Horseshoe ... Ring" or the brand "Oxford Diamond" must not land in shoes.
  { top: TOPS.trangSuc, sub: sub("nhan", "Nhẫn"), pattern: w("rings?|wedding bands?|eternity bands?") },
  { top: TOPS.trangSuc, sub: sub("ghim-tram", "Ghim & trâm cài"), pattern: w("brooch(es)?|lapel pins?|pins?") },
  { top: TOPS.quanAo, sub: sub("do-boi", "Đồ bơi"), pattern: w("swimsuits?|swimwear|bikinis?|swim trunks?|bathing suits?|rash guard|tankini") },
  { top: TOPS.quanAo, sub: sub("do-ngu-do-lot", "Đồ ngủ & đồ lót"), pattern: w("pajamas?|sleepwear|nightgowns?|nightshirt|robes?|lingerie|bras?|bralettes?|panty|panties|underwear|boxers?|briefs?|babydoll|loungewear|socks?") },
  { top: TOPS.quanAo, sub: sub("vay-dam", "Váy & đầm"), pattern: w("dress(es)?|skirts?|gowns?|sundress|jumpsuits?|rompers?") },
  { top: TOPS.quanAo, sub: sub("quan", "Quần"), pattern: w("pants|jeans|shorts|leggings?|trousers|joggers?|sweatpants|overalls|capris?") },
  { top: TOPS.quanAo, sub: sub("ao", "Áo"), pattern: w("shirts?|t-shirts?|tees?|tops?|blouses?|tanks?|hoodies?|sweatshirts?|sweaters?|cardigans?|jackets?|coats?|vests?|polos?|tunics?|camis?|pullovers?|blazers?|bodysuits?|jerseys?") },
  { top: TOPS.giayDep, sub: sub("giay-cao-got", "Giày cao gót"), pattern: w("heels?|pumps?|stilettos?|wedges?") },
  { top: TOPS.giayDep, sub: sub("bot", "Bốt"), pattern: w("boots?|booties|chelsea") },
  { top: TOPS.giayDep, sub: sub("sandal-dep", "Sandal & dép"), pattern: w("sandals?|slippers?|flip[- ]flops?|slides?|clogs?|mules?") },
  { top: TOPS.giayDep, sub: sub("giay-the-thao", "Giày thể thao"), pattern: w("sneakers?|running shoes?|athletic shoes?|trainers?|tennis shoes?|walking shoes?|basketball shoes?|training shoes?") },
  { top: TOPS.giayDep, sub: sub("giay-khac", "Giày khác"), pattern: w("shoes?|loafers?|oxfords?|flats|moccasins?") },
  { top: TOPS.tuiVi, sub: sub("vi", "Ví"), pattern: w("wallets?|card holders?|card cases?|coin purses?|checkbook|money clips?") },
  { top: TOPS.tuiVi, sub: sub("balo", "Balo"), pattern: w("backpacks?|daypacks?") },
  { top: TOPS.tuiVi, sub: sub("tui-tote", "Túi tote"), pattern: w("totes?") },
  { top: TOPS.trangSuc, sub: sub("bong-tai", "Bông tai"), pattern: w("earrings?|ear studs?|hoop earrings?") },
  { top: TOPS.trangSuc, sub: sub("vong-tay", "Vòng tay"), pattern: w("bracelets?|bangles?|anklets?") },
  { top: TOPS.trangSuc, sub: sub("day-chuyen", "Dây chuyền"), pattern: w("necklaces?|pendants?|chokers?|lockets?") },
  { top: TOPS.phuKien, sub: sub("gang-tay", "Găng tay"), pattern: w("gloves?|mittens?") },
  { top: TOPS.phuKien, sub: sub("that-lung", "Thắt lưng"), pattern: w("belts?|suspenders?") },
  { top: TOPS.phuKien, sub: sub("khan", "Khăn"), pattern: w("scarf|scarves|shawls?|bandanas?") },
  { top: TOPS.phuKien, sub: sub("mu", "Mũ"), pattern: w("hats?|caps?|beanies?|visors?|berets?|fedoras?") },
  { top: TOPS.tuiVi, sub: sub("tui-xach", "Túi xách & túi đeo"), pattern: w("handbags?|purses?|crossbody|shoulder bags?|satchels?|clutch(es)?|hobo|messenger|belt bags?|fanny packs?|bags?") },
]


const s = sub
/** Article types selected from Fashion Product Images (source taxonomy) mapped straight to the store tree. */
export const ARTICLES: Record<string, Placement> = {
  Tshirts: { top: TOPS.ao, sub: s("ao-thun", "Áo thun") }, Shirts: { top: TOPS.ao, sub: s("ao-so-mi", "Áo sơ mi") },
  Tops: { top: TOPS.ao, sub: s("ao-kieu", "Áo kiểu") }, Tunics: { top: TOPS.ao, sub: s("ao-kieu", "Áo kiểu") },
  Sweatshirts: { top: TOPS.ao, sub: s("ao-khoac-ao-ni", "Áo khoác & áo nỉ") }, Jackets: { top: TOPS.ao, sub: s("ao-khoac-ao-ni", "Áo khoác & áo nỉ") },
  Jeans: { top: TOPS.quan, sub: s("quan-jeans", "Quần jeans") }, Trousers: { top: TOPS.quan, sub: s("quan-dai", "Quần dài") },
  Shorts: { top: TOPS.quan, sub: s("quan-short", "Quần short") },
  Dresses: { top: TOPS.vayDam, sub: s("dam", "Đầm") }, Skirts: { top: TOPS.vayDam, sub: s("chan-vay", "Chân váy") },
  Kurtas: { top: TOPS.truyenThong, sub: s("kurta", "Kurta") }, Sarees: { top: TOPS.truyenThong, sub: s("sari", "Sari") },
}
const TOP_OF: Record<CatalogRecord["category"], Node> = { clothing: TOPS.quanAo, shoes: TOPS.giayDep, bags: TOPS.tuiVi,
  watches: TOPS.dongHo, jewelry: TOPS.trangSuc, accessories: TOPS.phuKien }

/**
 * The source taxonomy when the dataset has one (an unmapped article type goes to its top category's "Khác"); otherwise
 * the first keyword rule matching the title, then the first two features, else the "Khác" category.
 */
export function placeProduct(record: CatalogRecord): Placement {
  if (record.taxonomy) {
    const top = TOP_OF[record.category]
    return ARTICLES[record.taxonomy.article] ?? { top, sub: top === TOPS.dongHo ? null : s(`${top.handle}-khac`, "Khác") }
  }
  const rule = RULES.find((r) => r.pattern.test(record.title)) ?? RULES.find((r) => r.pattern.test(record.features.slice(0, 2).join(" ")))
  return rule ? { top: rule.top, sub: rule.sub } : { top: TOPS.khac, sub: null }
}

/** The categories the import needs for these records (only non-empty ones): tops in menu order, then subs with parents. */
export function categoryTree(records: readonly CatalogRecord[]): Array<{ handle: string; name: string; parent: string | null }> {
  const places = records.map(placeProduct)
  const tops = Object.values(TOPS).filter((t) => places.some((p) => p.top.handle === t.handle))
  const out: Array<{ handle: string; name: string; parent: string | null }> = tops.map((t) => ({ ...t, parent: null }))
  const seen = new Set(out.map((c) => c.handle))
  for (const p of places) {
    if (p.sub && !seen.has(p.sub.handle)) { out.push({ ...p.sub, parent: p.top.handle }); seen.add(p.sub.handle) }
  }
  return out
}

export const COLLECTIONS = { nam: "Nam", nu: "Nữ", "tre-em": "Trẻ em", unisex: "Unisex" } as const
export type CollectionHandle = keyof typeof COLLECTIONS

/** Audience collection from the source "Department" (womens, mens, girls, boys, baby, unisex); none when absent. */
export function audienceOf(record: CatalogRecord): CollectionHandle | null {
  const department = (record.details.Department ?? "").toLowerCase()
  if (!department) { return null }
  if (/\b(girls?|boys?|baby|kids?|toddler|infant)/.test(department)) { return "tre-em" }
  if (/women|ladies/.test(department)) { return "nu" }
  if (/\bmen|\bmens/.test(department) || department === "men") { return "nam" }
  if (/unisex/.test(department)) { return "unisex" }
  return null
}
