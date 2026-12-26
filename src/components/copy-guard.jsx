"use client";

import { useEffect } from "react";

function isEditableNode(node) {
  if (!node) return false;
  const element =
    node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  if (!(element instanceof Element)) return false;
  return Boolean(
    element.closest(
      "input, textarea, [contenteditable=''], [contenteditable='true']",
    ),
  );
}

function shouldAllowCopy(target) {
  const selection = window.getSelection();
  return (
    isEditableNode(target) ||
    isEditableNode(document.activeElement) ||
    isEditableNode(selection?.anchorNode)
  );
}

/**
 * Prevents copying or cutting rendered page text while keeping text selection
 * visible and leaving form fields and explicit copy buttons unaffected.
 */
export function CopyGuard() {
  useEffect(() => {
    function handleCopyOrCut(e) {
      if (shouldAllowCopy(e.target)) return;
      e.preventDefault();
    }

    function handleKeyDown(e) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key !== "c" && key !== "x") return;
      if (shouldAllowCopy(e.target)) return;
      e.preventDefault();
    }

    document.addEventListener("copy", handleCopyOrCut, true);
    document.addEventListener("cut", handleCopyOrCut, true);
    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.removeEventListener("copy", handleCopyOrCut, true);
      document.removeEventListener("cut", handleCopyOrCut, true);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, []);

  return null;
}
