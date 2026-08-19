"use client";

import { parseAsBoolean, parseAsString, useQueryState } from "nuqs";

export type SheetName = "document-upload" | "person-add";

export function useSheet() {
  const [sheet, setSheet] = useQueryState("sheet", parseAsString);
  const [id, setId] = useQueryState("id", parseAsString);

  return {
    sheet: sheet as SheetName | null,
    id,
    open(name: SheetName, recordId?: string) {
      void setSheet(name);
      void setId(recordId ?? null);
    },
    close() {
      void setSheet(null);
      void setId(null);
    },
    isOpen(name: SheetName) {
      return sheet === name;
    },
  };
}

export function useDock() {
  const [open, setOpen] = useQueryState(
    "source",
    parseAsBoolean.withDefault(false),
  );

  return {
    isOpen: open,
    open() {
      void setOpen(true);
    },
    close() {
      void setOpen(false);
    },
    toggle() {
      void setOpen(!open);
    },
  };
}
