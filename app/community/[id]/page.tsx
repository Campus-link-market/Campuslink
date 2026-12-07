import { Suspense } from "react";
import CommunityDetailClient from "./community-detail-client";

type PageProps = {
  params: Promise<{ id: string }>;
};

async function CommunityContent({ params }: PageProps) {
  const { id } = await params;

  return <CommunityDetailClient communityId={id} />;
}

export default function CommunityDetailPage({
  params,
}: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <p>Loading community...</p>
        </div>
      }
    >
      <CommunityContent params={params} />
    </Suspense>
  );
}