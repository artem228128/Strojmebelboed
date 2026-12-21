import type { Item } from "@/lib/catalog/types";
import { LoadImg } from "./LoadImg";
import { ProductVisual } from "./ProductVisual";

export function ItemImage({ item, className = "", eager = false }: { item: Pick<Item, "images" | "visual" | "color" | "plain" | "name">; className?: string; eager?: boolean }) {
  if (item.images[0])
    return (
      <div className={`relative isolate grid place-items-center overflow-hidden bg-cream ${className}`}>
        {/* Supplier photos are served from the supplier's CDN. */}
        <LoadImg src={item.images[0]} alt={item.name} width={600} height={600} loading={eager ? "eager" : "lazy"} decoding="async" className="h-full w-full object-contain p-[10%] mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.05]" />
      </div>
    );
  return <ProductVisual visual={item.visual ?? "box"} color={item.color} plain={item.plain} className={className} />;
}

export const snapshot = (it: Item) => ({ sku: it.sku, name: it.name, price: it.price, unit: it.unit, image: it.images[0], visual: it.visual, color: it.color, plain: it.plain });
