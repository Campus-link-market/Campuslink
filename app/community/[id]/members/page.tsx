import { Suspense } from "react";
import CommunityMembersClient from "./members-client";

type PageProps = {
  params: Promise<{ id: string }>;
};

async function MembersContent({ params }: PageProps) {
  const { id } = await params;

  return <CommunityMembersClient communityId={id} />;
}

export default function CommunityMembersPage({
  params,
}: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <p>Loading members directory...</p>
        </div>
      }
    >
      <MembersContent params={params} />
    </Suspense>
  );
}