"use client";

import { useCallback, useRef, useState } from "react";

export interface ContentEditorProps {
  initialValue?: string;
  placeholder?: string;
  onChange?: (value: string) => void;
  onBlur?: (value: string) => void;
  className?: string;
  disabled?: boolean;
}

export function ContentEditor({
  initialValue = "",
  placeholder = "Start typing...",
  onChange,
  onBlur,
  className,
  disabled = false,
}: ContentEditorProps) {
  const [value, setValue] = useState(initialValue);
  const editorRef = useRef<HTMLDivElement>(null);

  const handleInput = useCallback(() => {
    const content = editorRef.current?.innerHTML ?? "";
    setValue(content);
    onChange?.(content);
  }, [onChange]);

  const handleBlur = useCallback(() => {
    const content = editorRef.current?.innerHTML ?? "";
    onBlur?.(content);
  }, [onBlur]);

  return (
    <div
      ref={editorRef}
      contentEditable={!disabled}
      suppressContentEditableWarning
      onInput={handleInput}
      onBlur={handleBlur}
      data-placeholder={placeholder}
      className={className}
      style={{
        minHeight: "100px",
        outline: "none",
        wordBreak: "break-word",
      }}
      dangerouslySetInnerHTML={{ __html: value }}
    />
  );
}
