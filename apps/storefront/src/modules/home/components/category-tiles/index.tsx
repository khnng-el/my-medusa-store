import { listCategories } from "@lib/data/categories"
import { listProducts } from "@lib/data/products"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

type TopCategory = { id: string; name: string; handle: string; metadata?: Record<string, unknown> | null }

/** The store's top categories (same nav_order rule as the header bar), each pictured by one of its own products. */
export default async function CategoryTiles({ countryCode }: { countryCode: string }) {
  const categories = ((await listCategories({ fields: "id,name,handle,metadata", parent_category_id: "null" })
    .catch(() => [])) as TopCategory[])
    .filter((c) => typeof c.metadata?.nav_order === "number")
    .sort((a, b) => Number(a.metadata!.nav_order) - Number(b.metadata!.nav_order))
  if (!categories.length) return null
  const tiles = await Promise.all(categories.map(async (category) => {
    const { response } = await listProducts({ countryCode, queryParams: { category_id: [category.id], limit: 1, fields: "thumbnail" } })
      .catch(() => ({ response: { products: [] } }))
    return { ...category, thumbnail: response.products[0]?.thumbnail ?? null }
  }))
  return (
    <div className="content-container py-12">
      <h2 className="txt-xlarge mb-6">Danh mục</h2>
      <ul className="grid grid-cols-2 small:grid-cols-4 gap-4">
        {tiles.map((tile) => (
          <li key={tile.id}>
            <LocalizedClientLink href={`/categories/${tile.handle}`} className="group block overflow-hidden rounded-large border border-ui-border-base">
              <div className="aspect-[3/4] bg-ui-bg-subtle overflow-hidden">
                {tile.thumbnail && (
                  // Medusa-served catalog photo; the starter's next/image config is unoptimized anyway.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={tile.thumbnail} alt={tile.name} loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                )}
              </div>
              <p className="px-3 py-2 txt-compact-medium-plus text-ui-fg-base">{tile.name}</p>
            </LocalizedClientLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
