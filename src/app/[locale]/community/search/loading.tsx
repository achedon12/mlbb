import { DexLoading } from "@/components/dex-loading";

export default function Loading() {
  return (
    <div className="page-wrap py-10 sm:py-14">
      <DexLoading say="loadingForum" lines={6} className="max-w-4xl" />
    </div>
  );
}
