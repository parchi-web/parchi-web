"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  CloudUploadIcon,
  UserAdd01Icon,
  Alert02Icon,
} from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { useSheet } from "./use-sheet";

export function GlobalSheets() {
  return (
    <>
      <DocumentUploadSheet />
      <PersonAddSheet />
    </>
  );
}

function SheetIcon({ icon }: { icon: typeof CloudUploadIcon }) {
  return (
    <div className="mb-1 flex size-11 items-center justify-center rounded-xl border bg-muted">
      <HugeiconsIcon icon={icon} size={22} strokeWidth={1.5} />
    </div>
  );
}

function DocumentUploadSheet() {
  const { isOpen, close } = useSheet();

  return (
    <Sheet open={isOpen("document-upload")} onOpenChange={(o) => !o && close()}>
      <SheetContent side="right">
        <SheetHeader>
          <SheetIcon icon={CloudUploadIcon} />
          <SheetTitle>Add a document</SheetTitle>
          <SheetDescription>
            Photograph or upload a report. Nothing is extracted until the
            pipeline can anchor each value to a patch of the page.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="upload-subject">Whose record</Label>
            <Select>
              <SelectTrigger id="upload-subject" className="w-full">
                <SelectValue placeholder="Select a person" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="self">Myself</SelectItem>
                <SelectItem value="parent">Parent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="upload-file">File</Label>
            <label
              htmlFor="upload-file"
              className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center transition-colors hover:bg-accent/40"
            >
              <HugeiconsIcon
                icon={CloudUploadIcon}
                size={40}
                strokeWidth={1.25}
                className="text-muted-foreground"
              />
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium">
                  Choose a PDF or photo
                </span>
                <span className="text-xs text-muted-foreground">
                  Up to 50 pages per document
                </span>
              </div>
              <Input
                id="upload-file"
                type="file"
                accept="application/pdf,image/*"
                className="sr-only"
              />
            </label>
          </div>

          <div className="flex gap-3 rounded-xl border bg-muted/40 px-4 py-3">
            <HugeiconsIcon
              icon={Alert02Icon}
              size={20}
              strokeWidth={1.5}
              className="mt-0.5 shrink-0 text-muted-foreground"
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Handwritten prescriptions are stored and classified but never read
              automatically. Parchi files and cites; it does not interpret.
            </p>
          </div>
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button disabled>Add document</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function PersonAddSheet() {
  const { isOpen, close } = useSheet();

  return (
    <Sheet open={isOpen("person-add")} onOpenChange={(o) => !o && close()}>
      <SheetContent side="right">
        <SheetHeader>
          <SheetIcon icon={UserAdd01Icon} />
          <SheetTitle>Add a person</SheetTitle>
          <SheetDescription>
            A record belongs to the person it describes, not to the account
            holding it.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="person-name">Full name</Label>
            <Input id="person-name" placeholder="As printed on their reports" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="person-relation">Relationship to you</Label>
            <Select>
              <SelectTrigger id="person-relation" className="w-full">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="self">Myself</SelectItem>
                <SelectItem value="parent">Parent</SelectItem>
                <SelectItem value="spouse">Spouse</SelectItem>
                <SelectItem value="child">Child</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button disabled>Add person</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
