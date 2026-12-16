import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Package } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { EmptyState } from "@/components/ui/EmptyState";

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Link
          href="/inventory"
          className="inline-flex items-center gap-1 text-[#1d6fe2] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Inventory
        </Link>
      </div>

      <PageHeader title={`Product ${id}`} />

      <SectionCard title="Details" noPadding>
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title="Product not found"
          action={
            <Link
              href="/inventory"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
            >
              Back to Inventory
            </Link>
          }
        />
      </SectionCard>
    </div>
  );
}

export default function ProductDetailPage(
  props: PageProps<"/inventory/[id]">
) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-[#dce7f3] bg-white p-8 text-sm text-slate-500">
          Loading product stock card...
        </div>
      }
    >
      <ProductDetailContent params={props.params} />
    </Suspense>
  );
}
