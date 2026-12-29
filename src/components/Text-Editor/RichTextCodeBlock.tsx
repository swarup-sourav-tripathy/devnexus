"use client";

import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { Code2, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { getCodeLanguageLabel } from "@/lib/code-languages";

type Highlighter = ReturnType<
  typeof import("lowlight").createLowlight
>;

type HighlightTree = ReturnType<
  Highlighter["highlight"]
>;

let highlighterPromise:
  | Promise<Highlighter>
  | undefined;

function getHighlighter() {
  highlighterPromise ??= import("lowlight")
    .then(({ createLowlight, common }) =>
      createLowlight(common),
    )
    .catch((error) => {
      highlighterPromise = undefined;
      throw error;
    });

  return highlighterPromise;
}

const AUTO_LANGUAGES = [
  "javascript",
  "typescript",
  "python",
  "java",
  "cpp",
  "sql",
  "css",
  "json",
  "xml",
  "bash",
];

function renderTokens(
  nodes: HighlightTree["children"],
): ReactNode {
  return nodes.map((node, index) => {
    if (node.type === "text") {
      return node.value;
    }

    if (node.type === "element") {
      const classes = node.properties.className;

      return (
        <span
          key={index}
          className={
            Array.isArray(classes)
              ? classes
                  .filter(
                    (value) =>
                      typeof value === "string",
                  )
                  .join(" ")
              : undefined
          }
        >
          {renderTokens(node.children)}
        </span>
      );
    }

    return null;
  });
}

interface RichTextCodeBlockProps {
  code: string;
  language?: string;
}

interface HighlightResult {
  code: string;
  language?: string;
  tree: HighlightTree;
}

export default function RichTextCodeBlock({
  code,
  language,
}: RichTextCodeBlockProps) {
  const { toast } = useToast();

  const [result, setResult] =
    useState<HighlightResult | null>(null);

  useEffect(() => {
    // Avoid expensive highlighting of very large snippets.
    const limit = language ? 10_000 : 4_000;

    if (
      !code.trim() ||
      code.length > limit ||
      language?.toLowerCase() === "plaintext"
    ) {
      return;
    }

    let cancelled = false;

    void getHighlighter()
      .then((highlighter) => {
        if (cancelled) return;

        const normalizedLanguage =
          language?.toLowerCase();

        if (
          normalizedLanguage &&
          !highlighter.registered(normalizedLanguage)
        ) {
          return;
        }

        const tree = normalizedLanguage
          ? highlighter.highlight(
              normalizedLanguage,
              code,
            )
          : highlighter.highlightAuto(code, {
              subset: AUTO_LANGUAGES.filter(
                (name) => highlighter.registered(name),
              ),
            });

        if (
          !normalizedLanguage &&
          (tree.data?.relevance ?? 0) < 2
        ) {
          return;
        }

        setResult({
          code,
          language,
          tree,
        });
      })
      .catch(() => {
        // Plain text remains available if highlighting fails.
      });

    return () => {
      cancelled = true;
    };
  }, [code, language]);

  const highlighted =
    result?.code === code &&
    result.language === language
      ? result.tree
      : null;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);

      toast({
        title: "Code copied",
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Unable to copy code",
        description: "Please select and copy the code manually.",
      });
    }
  }

  return (
    <div
      className="devnexus-code-block min-w-0
        overflow-hidden rounded-xl border bg-muted/30"
    >
      <div
        className="flex items-center justify-between
          gap-3 border-b bg-muted/40 px-3 py-2"
      >
        <div
          className="flex min-w-0 items-center gap-2
            text-xs font-medium text-muted-foreground"
        >
          <Code2 className="h-4 w-4 shrink-0 text-primary" />

          <span className="truncate">
            {getCodeLanguageLabel(language)}
          </span>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void copyCode()}
          className="h-7 shrink-0 gap-1.5 px-2 text-xs"
          aria-label="Copy code snippet"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy
        </Button>
      </div>

      <pre tabIndex={0} aria-label="Code snippet">
        <code>
          {highlighted
            ? renderTokens(highlighted.children)
            : code}
        </code>
      </pre>
    </div>
  );
}
