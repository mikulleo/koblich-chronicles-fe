import { Suspense } from "react";
import { ChartGallery } from "@/components/charts/chart-gallery";
import { PageHeader } from "@/components/layout/page-header";

export default function ChartsPage() {
  return (
    <div>
      <PageHeader eyebrow="The model book" title="Stock Charts">
        Annotated MarketSurge charts of the trades worth studying. Filter by ticker or tag to find a pattern.
      </PageHeader>
      <Suspense fallback={<p>Loading charts...</p>}>
        <ChartGallery />
      </Suspense>
    </div>
  );
}
