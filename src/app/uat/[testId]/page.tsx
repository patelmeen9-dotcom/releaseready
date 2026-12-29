import { UatCaseDetail } from "@/components/uat-case-detail";

export default async function UatDetailPage({ params }: { params: Promise<{ testId: string }> }) {
  const { testId } = await params;
  // Existence is validated client-side against stored data in UatCaseDetail,
  // which calls notFound() for unknown IDs (data lives in browser storage).
  return <UatCaseDetail testId={testId} />;
}
