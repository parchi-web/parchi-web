"use client";

import { Toaster as Sonner } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CheckmarkCircle02Icon,
  Alert02Icon,
  InformationCircleIcon,
  Loading03Icon,
} from "@hugeicons/core-free-icons";

export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      offset={20}
      gap={10}
      duration={5000}
      icons={{
        success: (
          <HugeiconsIcon icon={CheckmarkCircle02Icon} size={17} strokeWidth={1.8} />
        ),
        error: <HugeiconsIcon icon={Alert02Icon} size={17} strokeWidth={1.8} />,
        info: (
          <HugeiconsIcon icon={InformationCircleIcon} size={17} strokeWidth={1.8} />
        ),
        loading: (
          <HugeiconsIcon
            icon={Loading03Icon}
            size={17}
            strokeWidth={1.8}
            className="animate-spin"
          />
        ),
      }}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-md !border !border-ink/12 !bg-paper !text-ink !shadow-[0_8px_24px_-12px_rgba(22,19,31,0.35)] !font-sans !gap-3 !px-4 !py-3.5",
          title: "!text-[0.8125rem] !font-medium",
          description: "!text-[0.75rem] !text-pencil !leading-relaxed",
          icon: "!text-graphite !m-0",
          success: "![&_[data-icon]]:text-ink",
          error: "!border-flag/25 ![&_[data-icon]]:text-flag",
          actionButton:
            "!rounded-sm !bg-ink !text-paper !text-[0.75rem] !px-2.5 !h-7",
          cancelButton:
            "!rounded-sm !bg-secondary !text-graphite !text-[0.75rem] !px-2.5 !h-7",
          closeButton: "!rounded-sm !border-ink/12 !bg-paper !text-graphite",
        },
      }}
    />
  );
}
