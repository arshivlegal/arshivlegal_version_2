import { describe, expect, it } from "vitest";
import { hasVisibleRichText, sanitizeRichHtml } from "@/lib/richText";

describe("rich HTML protection", () => {
  it("keeps permitted legal content", () => {
    expect(sanitizeRichHtml("<h2>Heading</h2><p><strong>Important</strong> text.</p>")).toContain("<h2>Heading</h2>");
  });

  it("removes scripts, event handlers, iframe and javascript URLs", () => {
    const output = sanitizeRichHtml('<p onclick="alert(1)">Safe</p><script>alert(1)</script><iframe src="https://evil.test"></iframe><a href="javascript:alert(1)">bad</a>');
    expect(output).toContain("Safe");
    expect(output).not.toMatch(/script|onclick|iframe|javascript:/i);
  });

  it("rejects content that becomes empty after sanitization", () => {
    expect(hasVisibleRichText(sanitizeRichHtml("<script>alert(1)</script>"))).toBe(false);
  });
});
