// src/app/(frontend)/trades/page.tsx
import { Suspense } from "react";
import { Metadata } from "next";
import { Loader2 } from "lucide-react";
import { TradesTabView } from "@/components/trades/trades-tab-view";
import { OneOnOneSurveyPrompt } from "@/components/trades/one-on-one-survey-prompt";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Trades | Koblich Chronicles",
  description: "View and analyze your stock trades with exposure management and performance metrics",
};

export default function TradesPage() {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="The model book" title="Trading Dashboard">
        Comprehensive trading management with trade logs, position exposure visualization, and performance analytics.
      </PageHeader>

      <OneOnOneSurveyPrompt />

      <Suspense fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="ml-2 text-muted-foreground">Loading trades...</span>
        </div>
      }>
        <TradesTabView defaultTab="log" />
      </Suspense>
    </div>
  );
}
