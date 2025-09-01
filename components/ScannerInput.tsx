"use client";

import { useEffect, useRef } from "react";
import clsx from "clsx";

type Props = {
  onSubmit: (code: string) =&gt; void;
  placeholder?: string;
  className?: string;
  autoSelect?: boolean;
  label?: string;
};

export default function ScannerInput({
  onSubmit,
  placeholder = "Scan barcode...",
  className,
  autoSelect = true,
  label,
}: Props) {
  const ref = useRef&lt;HTMLInputElement&gt;(null);

  useEffect(() =&gt; {
    const el = ref.current;
    if (!el) return;
    // autofocus and optionally select text to allow quick replacement on next scan
    el.focus();
    if (autoSelect) el.select();

    const handleKeyDown = (e: KeyboardEvent) =&gt; {
      if (e.key === "Enter") {
        e.preventDefault();
        const value = el.value.trim();
        if (value) {
          onSubmit(value);
          el.value = "";
        }
      }
    };
    el.addEventListener("keydown", handleKeyDown);
    return () =&gt; el.removeEventListener("keydown", handleKeyDown);
  }, [onSubmit, autoSelect]);

  return (
    &lt;div className={clsx("flex flex-col gap-1", className)}&gt;
      {label ? &lt;label className="text-sm text-gray-700"&gt;{label}&lt;/label&gt; : null}
      &lt;input
        ref={ref}
        type="text"
        inputMode="numeric"
        className="w-full rounded border bg-white px-3 py-2 text-lg"
        placeholder={placeholder}
      /&gt;
      &lt;p className="text-xs text-gray-500"&gt;Use a physical barcode scanner. Press Enter suffix to submit.&lt;/p&gt;
    &lt;/div&gt;
  );
}