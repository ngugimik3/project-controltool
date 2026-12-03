"use client";
import { useLayoutEffect, useRef } from "react";

export function AutoTextarea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };
  // while typing, only grow (never shrink), so manual drag-resize isn't undone
  const grow = () => {
    const el = ref.current;
    if (el && el.scrollHeight > el.clientHeight) {
      el.style.height = `${el.scrollHeight}px`;
    }
  };

  useLayoutEffect(fit, []);

  return (
    <textarea
      ref={ref}
      rows={1}
      {...props}
      style={{
        width: "100%",
        minHeight: 36,
        maxHeight: 400,
        overflowY: "auto",
        resize: "vertical",
        font: "inherit",
        lineHeight: 1.4,
        boxSizing: "border-box",
        ...props.style,
      }}
      onInput={(e) => {
        grow();
        props.onInput?.(e);
      }}
    />
  );
}
