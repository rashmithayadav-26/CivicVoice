
"use client";

import { useParams } from "next/navigation";

export default function IssueTestPage() {
  const params = useParams();

  return (
    <main className="p-10">
      <h1 className="text-3xl font-bold">
        Issue Details Route Working!
      </h1>
      <p className="mt-4">
        Issue ID: {String(params.id)}
      </p>
    </main>
  );
}
