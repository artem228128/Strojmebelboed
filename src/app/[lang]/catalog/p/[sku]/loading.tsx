import { ProductSkeleton } from "@/components/catalog/Skeletons";

export default function Loading() {
  return (
    <div className="wrap pb-28 pt-6 lg:py-14">
      <ProductSkeleton />
    </div>
  );
}
