import "server-only";

export type Coverage = {
  subjectId: string;
  held: {
    documents: number;
    dated: number;
    undated: number;
    ambiguous: number;
    pages: number;
  };
  from: string | null;
  to: string | null;
  gaps: { from: string; to: string; months: number }[];
  unread: {
    documentId: string;
    inputClass: string | null;
    status: string;
    observedOn: string | null;
    pages: number | null;
    pagesWithText: number;
    valuesAnchored: number;
  }[];
  analytes: {
    analyte: string;
    readings: number;
    firstSeen: string | null;
    lastSeen: string | null;
  }[];
  computedAt: string;
};

export type Summary =
  | { generated: false; reason: string; coverage: Coverage }
  | {
      generated: true;
      coverage: Coverage;
      rule: string;
      events: {
        documentId: string;
        observedOn: string;
        ambiguousDate: boolean;
        inputClass: string | null;
        pages: number | null;
        readings: number;
      }[];
      eventsShown: number;
      eventsTotal: number;
      values: {
        valueId: string;
        documentId: string;
        analyte: string;
        value: string;
        unit: string;
        range: string;
        observedOn: string | null;
        pageIndex: number;
      }[];
      valuesShown: number;
      valuesTotal: number;
      analytesTotal: number;
      trends: {
        analyte: string;
        readings: number;
        firstOn: string;
        firstValue: string;
        lastOn: string;
        lastValue: string;
        unit: string;
      }[];
      unreadCount: number;
      unread: {
        documentId: string;
        observedOn: string | null;
        pageIndex: number;
        text: string;
      }[];
      compresses: boolean;
      generatedAt: string;
    };

export type TrendReading = {
  valueId: string;
  documentId: string;
  pageIndex: number;
  on: string;
  printed: string;
  amount: number;
  range: string;
  low: number | null;
  high: number | null;
};

export type Trends = {
  series: {
    measurement: string;
    unit: string;
    spellings: string[];
    readings: TrendReading[];
  }[];
  once: number;
  split: string[];
  undated: number;
  worded: number;
};
