"use client";

import { useEffect } from "react";

type Definition = { name: string; title: string; description: string; inputSchema: object; annotations: { readOnlyHint: boolean }; execute: (args?: Record<string, unknown>) => Promise<unknown> };
type Registry = { registerTool?: (tool: object, options?: { signal: AbortSignal }) => unknown };

// The browser API has moved twice while it is being designed: window.toolManager (current draft), document.modelContext and
// navigator.modelContext (earlier browsers and checkers). Each one this browser has is used.
function registries(): Registry[] {
  const found = [
    (window as unknown as { toolManager?: Registry }).toolManager,
    (document as unknown as { modelContext?: Registry }).modelContext,
    (navigator as unknown as { modelContext?: Registry }).modelContext,
  ].filter((r): r is Registry => typeof r?.registerTool === "function");
  return [...new Set(found)];
}

// WebMCP: offers the tools in lib/agentTools to an AI assistant working in the visitor's browser. A browser without this API loads
// nothing more than these lines.
export function AgentTools() {
  useEffect(() => {
    const targets = registries();
    if (!targets.length) return;
    const stop = new AbortController();

    void import("@/lib/agentTools").then(({ AGENT_TOOLS, BOOKING_INPUT, bookingPathFrom }) => {
      if (stop.signal.aborted) return;
      const tools: Definition[] = [
        ...AGENT_TOOLS.map(({ run, ...t }) => ({ ...t, annotations: { readOnlyHint: true }, execute: async (args?: Record<string, unknown>) => run(args ?? {}) })),
        {
          name: "open_booking_form",
          title: "Open the booking form",
          description: "Open the booking form in this tab with the service and place filled in. This does not make a booking: the customer completes the form and sends it.",
          inputSchema: BOOKING_INPUT,
          annotations: { readOnlyHint: false },
          execute: async (args) => {
            const path = bookingPathFrom(args ?? {});
            // After the answer has gone back: leaving the page first would lose it.
            window.setTimeout(() => window.location.assign(path), 0);
            return { opened: path };
          },
        },
      ];
      for (const target of targets) {
        for (const { execute, name, ...about } of tools) {
          // The earlier API reads the description from the tool itself, the current one from naturalLanguageProperties.
          const tool = { name, ...about, execute, naturalLanguageProperties: { ...about, outputSchema: { type: "object" } } };
          try {
            // Refused when the same tool is already there through another of the names above.
            Promise.resolve(target.registerTool!(tool, { signal: stop.signal })).catch(() => {});
          } catch {
            // The page works the same without it.
          }
        }
      }
    }).catch(() => {});

    return () => stop.abort();
  }, []);

  return null;
}
