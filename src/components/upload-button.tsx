"use client";

import { Suspense } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon } from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import { useSheet } from "@/components/sheets/use-sheet";

function Placeholder({ label }: { label: string }) {
  return (
    <Button disabled>
      <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={2} />
      {label}
    </Button>
  );
}

function UploadButtonInner() {
  const { open } = useSheet();
  return (
    <Button onClick={() => open("document-upload")}>
      <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={2} />
      Add document
    </Button>
  );
}

export function UploadButton() {
  return (
    <Suspense fallback={<Placeholder label="Add document" />}>
      <UploadButtonInner />
    </Suspense>
  );
}

function AddPersonButtonInner() {
  const { open } = useSheet();
  return (
    <Button onClick={() => open("person-add")}>
      <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={2} />
      Add person
    </Button>
  );
}

export function AddPersonButton() {
  return (
    <Suspense fallback={<Placeholder label="Add person" />}>
      <AddPersonButtonInner />
    </Suspense>
  );
}
