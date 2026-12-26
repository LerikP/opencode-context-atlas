import type { Plugin } from "@opencode/plugin";
import type { ModelInfo } from "@opencode/client";
import type { Report, Summary } from "./report.ts";
import { categoryTotals } from "./map.ts";
import { usageSummary, type ContextUsage } from "./summary.ts";

// Match lastAssistantWithUsage without loading Solid in the server process.
// Session totals accumulate across turns and cannot describe window occupancy.
export async function readUsage(context: Plugin.Context, sessionID: string,
  models: readonly ModelInfo[], signal?: AbortSignal): Promise<ContextUsage | null> {
  const session = await context.session.get({ sessionID }, { signal });
  if (session.location.directory !== context.location.directory) return null;
  const messages = await context.session.context({ sessionID }, { signal });
  const boundary = session.revert?.messageID;
  const end = boundary ? messages.findIndex((message) => message.id === boundary) : messages.length;
  for (let i = end - 1; i >= 0; i--) {
    const message = messages[i];
    if (message.type === "compaction" && message.status === "completed") break;
    if (message.type !== "assistant" || !message.tokens) continue;
    const { providerID, id } = message.model;
    const { input, output, reasoning, cache } = message.tokens;
    const model = models.findLast((item) => item.providerID === providerID && item.id === id && item.status !== "deprecated");
    const providers = model && await context.provider.list({}, { signal }).catch(() => null);
    return {
      total: input + output + reasoning + cache.read + cache.write,
      model: `${providerID}/${id}`,
      limit: providers?.data.some((item) => item.id === providerID) ? model?.limit.context || null : null,
    };
  }
  return null;
}

export function summarize(report: Report, usage: ContextUsage | null, includeSources = false): Summary {
  const { sessionID, snapshot, limit } = report;
  return {
    sessionID,
    usage: usageSummary(report, usage),
    snapshot: snapshot && {
      capturedAt: snapshot.capturedAt, model: snapshot.model, total: snapshot.total, limit,
      categories: categoryTotals(snapshot),
      ...(includeSources && { sources: snapshot.entries.map(({ preview: _, ...metadata }) => metadata) }),
    },
  };
}
