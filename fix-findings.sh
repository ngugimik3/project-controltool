#!/usr/bin/env bash
set -euo pipefail
cd "${1:-.}"

ROW=$(find . \( -path ./node_modules -o -path ./.next \) -prune -o -name visit-row.tsx -print | head -1)
[ -z "$ROW" ] && { echo "visit-row.tsx not found"; exit 1; }
DIR=$(dirname "$ROW")
CSS=$(find . \( -path ./node_modules -o -path ./.next \) -prune -o \( -name globals.css -o -name global.css \) -print | head -1)
[ -z "$CSS" ] && { echo "global css not found"; exit 1; }

# 1. client component
if [ ! -f "$DIR/auto-textarea.tsx" ]; then
cat > "$DIR/auto-textarea.tsx" <<'TSX'
"use client";
import { useLayoutEffect, useRef } from "react";

export function AutoTextarea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const grow = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };
  useLayoutEffect(grow, []);
  return (
    <textarea
      ref={ref}
      rows={1}
      {...props}
      onInput={(e) => {
        grow();
        props.onInput?.(e);
      }}
    />
  );
}
TSX
echo "created $DIR/auto-textarea.tsx"
fi

# 2. patch visit-row.tsx
cp "$ROW" "$ROW.bak"
python3 - "$ROW" <<'PY'
import re, sys
p = sys.argv[1]
s = open(p).read()
if "AutoTextarea" in s:
    print("visit-row already patched"); sys.exit(0)
new, n = re.subn(
    r'<input\s[^>]*name="notes"[^>]*/>',
    '<AutoTextarea\n            aria-label="Findings"\n            name="notes"\n            defaultValue={visit.notes}\n            placeholder="Key findings"\n          />',
    s, count=1, flags=re.S)
if n == 0:
    print("Findings input not found, no change"); sys.exit(1)
new = new.replace('import { AutoForm', 'import { AutoTextarea } from "@/components/auto-textarea";\nimport { AutoForm', 1)
open(p, "w").write(new)
print("patched", p)
PY

# 3. css
if ! grep -q "visit-notes textarea" "$CSS"; then
cp "$CSS" "$CSS.bak"
cat >> "$CSS" <<'CSSEOF'

.visit-notes textarea {
  field-sizing: content;
  width: 100%;
  min-height: 36px;
  max-height: 200px;
  overflow-y: auto;
  resize: none;
  font: inherit;
  line-height: 1.4;
  box-sizing: border-box;
}
.visit-form { align-items: start; }
CSSEOF
echo "appended css to $CSS"
fi

echo "done. check: git diff"
