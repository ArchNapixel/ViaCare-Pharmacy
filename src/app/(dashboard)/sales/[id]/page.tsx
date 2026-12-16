import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Receipt } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { EmptyState } from "@/components/ui/EmptyState";

async function SaleDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Link
          href="/sales"
          className="inline-flex items-center gap-1 text-[#1d6fe2] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Sales
        </Link>
      </div>

      <PageHeader title={`Receipt ${id}`} />

      <SectionCard title="Details" noPadding>
        <EmptyState
          icon={<Receipt className="h-5 w-5" />}
          title="Receipt not found"
          action={
            <Link
              href="/sales"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
            >
              Back to Sales
            </Link>
          }
        />
      </SectionCard>
    </div>
  );
}

export default function SaleDetailPage(props: PageProps<"/sales/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-[#dce7f3] bg-white p-8 text-sm text-slate-500">
          Loading receipt details...
        </div>
      }
    >
      <SaleDetailContent params={props.params} />
    </Suspense>
  );
}
