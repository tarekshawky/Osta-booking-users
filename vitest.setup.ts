// In the site, the big blocks load on demand (next/dynamic). Outside Next, tests render them straight away, so this stands in for it:
// it starts every load when the block file is read, and each test file waits for all of them before its first test.
import { beforeAll, vi } from "vitest";
import { createElement, type ComponentType } from "react";

const pending: Promise<unknown>[] = [];

vi.mock("next/dynamic", () => ({
  default: (loader: () => Promise<ComponentType<Record<string, unknown>>>) => {
    let Loaded: ComponentType<Record<string, unknown>> | null = null;
    pending.push(loader().then((c) => { Loaded = c; }));
    return function Dynamic(props: Record<string, unknown>) {
      return Loaded ? createElement(Loaded, props) : null;
    };
  },
}));

beforeAll(async () => { await Promise.all(pending); });
