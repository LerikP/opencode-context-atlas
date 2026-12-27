import { acpCaptureSchema, acpUsageSchema, atlasAcpKey, atlasAcpMethod } from "../acp.js";
import { categories } from "../map.js";
const command = { name: "atlas", description: "Show Context Atlas input estimates without calling the model" };
const isId = (id) => typeof id === "string" || typeof id === "number";
function parse(line) {
    try {
        return JSON.parse(line);
    }
    catch {
        return null;
    }
}
function describe({ snapshot, usage }) {
    const tokens = (n) => n.toLocaleString("en-US");
    const lines = ["**Context Atlas**"];
    if (usage)
        lines.push(`Context window: ${tokens(usage.used)}${usage.size ? " / " + tokens(usage.size) : ""} tokens`);
    if (snapshot) {
        lines.push(`Estimated input: ~${tokens(snapshot.total)} tokens`, "");
        for (const { category, tokens: n } of snapshot.categories.filter((r) => r.tokens > 0).sort((a, b) => b.tokens - a.tokens)) {
            lines.push(`- ${categories[category].label}: ~${tokens(n)}`);
        }
    }
    else {
        lines.push("No capture yet. Send a prompt with the ACP-enabled Context Atlas plugin installed in OpenCode v2.");
    }
    return lines.join("\n");
}
// The two directions have independent JSON-RPC ID spaces. Keep ordinary lines
// intact (including tool data, large numbers, permissions and unknown methods).
export function createBridge(toClient, toAgent) {
    const pending = new Map();
    const sessions = new Map();
    const nativeAtlas = new Set();
    const recent = new Set();
    const reply = (message) => toClient(JSON.stringify({ jsonrpc: "2.0", ...message }));
    function forget(sessionId) {
        recent.delete(sessionId);
        nativeAtlas.delete(sessionId);
        sessions.delete(sessionId);
    }
    function capture(payload) {
        const data = parse(payload);
        const session = sessions.get(data?.sessionId);
        if (!session)
            return;
        const parsed = acpCaptureSchema.safeParse(data);
        if (!parsed.success || (session.snapshot && session.snapshot.capturedAt >= parsed.data.capturedAt))
            return;
        session.snapshot = parsed.data;
        recent.delete(session.sessionId);
        recent.add(session.sessionId);
        if (recent.size > 8) {
            const oldest = recent.values().next().value;
            recent.delete(oldest);
            sessions.get(oldest).snapshot = null;
        }
    }
    function client(line) {
        const message = parse(line);
        if (!message?.method || !isId(message.id))
            return toAgent(line);
        const { id, method, params } = message;
        const sessionId = params?.sessionId;
        const blocks = params?.prompt;
        const slash = method === "session/prompt" && !nativeAtlas.has(sessionId) && Array.isArray(blocks) && blocks.length === 1 &&
            blocks[0]?.type === "text" && typeof blocks[0].text === "string" && blocks[0].text.trim() === "/atlas";
        if (method === atlasAcpMethod || slash) {
            const session = sessions.get(sessionId);
            if (!session)
                return reply({ id, error: { code: -32602, message: "Expected an open ACP sessionId" } });
            if (!slash)
                return reply({ id, result: session });
            reply({ method: "session/update", params: { sessionId, update: {
                        sessionUpdate: "agent_message_chunk", content: { type: "text", text: describe(session) },
                    } } });
            return reply({ id, result: { stopReason: "end_turn" } });
        }
        if (["initialize", "session/new", "session/load", "session/resume", "session/fork", "session/close", "session/delete"].includes(method)) {
            pending.set(id, { method, sessionId });
        }
        if (method === "session/prompt") {
            const session = sessions.get(sessionId);
            if (session) {
                session.snapshot = null;
                session.usage = null;
                recent.delete(sessionId);
            }
        }
        toAgent(line);
    }
    function agent(line) {
        const message = parse(line);
        if (!message)
            return toClient(line);
        if (message.method === "session/update") {
            const update = message.params?.update;
            if (update?.sessionUpdate === "available_commands_update" && Array.isArray(update.availableCommands)) {
                const sessionId = message.params.sessionId;
                if (update.availableCommands.some((item) => item?.name === command.name)) {
                    nativeAtlas.add(sessionId);
                }
                else {
                    nativeAtlas.delete(sessionId);
                    update.availableCommands.push(command);
                    return toClient(JSON.stringify(message));
                }
            }
            if (update?.sessionUpdate === "usage_update") {
                const session = sessions.get(message.params.sessionId);
                const usage = acpUsageSchema.safeParse(update);
                if (session && usage.success) {
                    session.usage = usage.data;
                    if (session.snapshot) {
                        update._meta = { ...update._meta, [atlasAcpKey]: session };
                        return toClient(JSON.stringify(message));
                    }
                }
            }
        }
        if (message.method || !isId(message.id))
            return toClient(line);
        const request = pending.get(message.id);
        pending.delete(message.id);
        if (!request || message.error || !("result" in message))
            return toClient(line);
        if (request.method === "initialize") {
            const caps = message.result?.agentCapabilities;
            if (caps && typeof caps === "object") {
                caps._meta = { ...caps._meta, [atlasAcpKey]: { version: 1, method: atlasAcpMethod } };
                return toClient(JSON.stringify(message));
            }
        }
        else if (request.method === "session/close" || request.method === "session/delete") {
            if (request.sessionId)
                forget(request.sessionId);
        }
        else {
            const sessionId = message.result?.sessionId ?? request.sessionId;
            if (typeof sessionId === "string" && sessionId) {
                recent.delete(sessionId);
                sessions.set(sessionId, { sessionId, snapshot: null, usage: null });
            }
        }
        toClient(line);
    }
    return { client, agent, capture };
}
