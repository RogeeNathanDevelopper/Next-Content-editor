"use client";

import { useContext } from "react";
import { EditableContext } from "./provider";
import type { EditableContextType } from "./types";

export function useEditable(): EditableContextType {
  const ctx = useContext(EditableContext);
  if (!ctx) {
    throw new Error("useEditable must be used within an EditableProvider");
  }
  return ctx;
}
