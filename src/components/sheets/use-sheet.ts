"use client";

import { parseAsString, useQueryState } from "nuqs";

export type SheetName = "document-upload" | "person-add" | "provenance";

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
