import { ListingSkeleton } from "@/components/catalog/Skeletons";

export default function Loading() {
  return (
    <div className="wrap py-10 lg:py-14">
      <ListingSkeleton />
    </div>
  );
}
