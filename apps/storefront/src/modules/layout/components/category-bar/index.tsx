import { listCategories } from "@lib/data/categories"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

type NavCategory = { id: string; name: string; handle: string; metadata?: Record<string, unknown> | null
  category_children?: Array<{ id: string; name: string; handle: string }> | null }

/**
 * Store category menu. Only top-level categories that opt in with a numeric `metadata.nav_order` are shown (the catalog
 * import sets it), so sample categories from the starter seed stay out of the header.
 */
export default async function CategoryBar() {
  const categories = (await listCategories({ fields: "id,name,handle,metadata,*category_children", parent_category_id: "null" })
    .catch(() => [])) as NavCategory[]
  const menu = categories
    .filter((c) => typeof c.metadata?.nav_order === "number")
    .sort((a, b) => Number(a.metadata!.nav_order) - Number(b.metadata!.nav_order))
  if (!menu.length) { return null }
  return (
    <nav className="border-b border-ui-border-base bg-white" aria-label="Danh mục sản phẩm" data-testid="category-bar">
      <ul className="content-container flex flex-wrap items-center gap-x-6 gap-y-1 h-auto min-h-10 py-2 txt-small text-ui-fg-subtle">
        {menu.map((category) => (
          <li key={category.id} className="relative group/cat">
            <LocalizedClientLink href={`/categories/${category.handle}`} className="hover:text-ui-fg-base font-medium">
              {category.name}
            </LocalizedClientLink>
            {category.category_children?.length ? (
              <ul className="absolute left-0 top-full z-50 hidden min-w-44 flex-col gap-1 rounded-md border border-ui-border-base bg-white p-3 shadow-md group-hover/cat:flex group-focus-within/cat:flex">
                {category.category_children.map((child) => (
                  <li key={child.id}>
                    <LocalizedClientLink href={`/categories/${child.handle}`} className="block whitespace-nowrap hover:text-ui-fg-base">
                      {child.name}
                    </LocalizedClientLink>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </nav>
  )
}
