"use client";

import { useLayoutEffect, useReducer, useRef, type ChangeEvent, type KeyboardEvent } from "react";

/**
 * Keeps the caret next to the same digit when a mask re-formats the text, and makes
 * Backspace/Delete step over the mask's separators.
 * `format` gets the digits typed so far; `onDigits` reports them.
 */
export function useMaskedInput(
  value: string,
  format: (digits: string) => string,
  onDigits: (digits: string) => void,
  maxDigits: number,
) {
  const ref = useRef<HTMLInputElement>(null);
  const caretDigits = useRef<number | null>(null);
  // A change that leaves the value as it was must still re-render, to put the caret back.
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const display = format(value);

  useLayoutEffect(() => {
    const input = ref.current;
    if (!input || caretDigits.current === null || document.activeElement !== input) return;
    let pos = 0;
    let seen = 0;
    while (pos < display.length && seen < caretDigits.current) {
      if (/\d/.test(display[pos])) seen += 1;
      pos += 1;
    }
    input.setSelectionRange(pos, pos);
    caretDigits.current = null;
  });

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    const before = raw.slice(0, e.target.selectionStart ?? raw.length);
    caretDigits.current = before.replace(/\D/g, "").length;
    onDigits(raw.replace(/\D/g, "").slice(0, maxDigits));
    rerender();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    const { selectionStart: at, selectionEnd: end, value: text } = e.currentTarget;
    if (at === null || at !== end) return;
    if (e.key === "Backspace" && at > 0 && !/\d/.test(text[at - 1])) {
      e.currentTarget.setSelectionRange(at - 1, at - 1);
    } else if (e.key === "Delete" && at < text.length && !/\d/.test(text[at])) {
      e.currentTarget.setSelectionRange(at + 1, at + 1);
    }
  }

  return { ref, value: display, onChange, onKeyDown };
}
