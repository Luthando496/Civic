"use client"; // Error boundaries must be Client Components.

import { useEffect } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Never show the raw error to users: it can contain internal details.
  return (
    <EmptyState title="Something went wrong">
      <p className="mb-4">The page could not be loaded. Please try again.</p>
      <Button onClick={() => retry()}>Try again</Button>
    </EmptyState>
  );
}
