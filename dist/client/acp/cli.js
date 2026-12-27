#!/usr/bin/env node
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmdirSync } from "node:fs";
import { createServer } from "node:net";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createBridge } from "./bridge.js";
function forward(input, output) {
    let blocked = false;
    return (line) => {
        if (!output.write(line + "\n") && !blocked) {
            blocked = true;
            input.pause();
            output.once("drain", () => {
                blocked = false;
                input.resume();
            });
        }
    };
}
function withPlugin() {
    try {
        const config = JSON.parse(process.env.OPENCODE_CONFIG_CONTENT || "{}");
        if (!config || typeof config !== "object" || Array.isArray(config) ||
            ("plugins" in config && !Array.isArray(config.plugins)))
            throw new Error();
        const plugin = fileURLToPath(new URL("../../../", import.meta.url)).slice(0, -1);
        const plugins = config.plugins ?? [];
        if (!plugins.includes(plugin))
            plugins.push(plugin);
        return { OPENCODE_CONFIG_CONTENT: JSON.stringify({ ...config, plugins }) };
    }
    catch {
        throw new Error("Cannot merge Atlas into OPENCODE_CONFIG_CONTENT. Expected a JSON object with an optional plugins array.");
    }
}
async function run(binary, config) {
    // A short, private directory also fits macOS's Unix socket path limit.
    const directory = process.platform === "win32" ? null : mkdtempSync("/tmp/context-atlas-");
    const path = directory ? directory + "/acp" : "\\\\.\\pipe\\context-atlas-" + randomUUID();
    const server = createServer((socket) => {
        let payload = "";
        socket.setEncoding("utf8").setTimeout(2000, () => socket.destroy());
        socket.on("error", () => { });
        socket.on("data", (chunk) => {
            payload += chunk;
            if (payload.length > 4096)
                socket.destroy();
        });
        socket.on("end", () => { if (payload.length <= 4096)
            bridge.capture(payload); });
    });
    server.maxConnections = 32;
    server.on("close", () => { if (directory)
        rmdirSync(directory); });
    await new Promise((ready, reject) => {
        server.once("error", reject);
        server.listen(path, ready);
    });
    const agent = spawn(binary, ["acp"], {
        stdio: ["pipe", "pipe", "inherit"],
        env: { ...process.env, ...config, CONTEXT_ATLAS_ACP_SOCKET: path },
    });
    const bridge = createBridge(forward(agent.stdout, process.stdout), forward(process.stdin, agent.stdin));
    const clientLines = createInterface({ input: process.stdin, crlfDelay: Infinity });
    const agentLines = createInterface({ input: agent.stdout, crlfDelay: Infinity });
    clientLines.on("line", bridge.client);
    agentLines.on("line", bridge.agent);
    clientLines.on("close", () => agent.stdin.end());
    agent.stdin.on("error", () => agent.kill());
    process.stdout.on("error", () => agent.kill());
    for (const signal of ["SIGINT", "SIGTERM"])
        process.on(signal, () => agent.kill(signal));
    agent.on("error", () => {
        console.error("Could not start OpenCode v2. Set OPENCODE_V2_BINARY to its executable path.");
        process.exitCode = 1;
    });
    agent.on("close", (code) => {
        clientLines.close();
        process.stdin.pause();
        server.close();
        process.exitCode = code ?? 1;
    });
}
const { values } = parseArgs({ options: {
        opencode: { type: "string" }, "with-plugin": { type: "boolean" }, help: { type: "boolean" },
    } });
if (values.help) {
    console.error("Usage: context-atlas-acp [--opencode PATH] [--with-plugin]\n" +
        "Defaults to OPENCODE_V2_BINARY or opencode. --with-plugin loads this copy of Atlas for this process only.");
}
else {
    await run(values.opencode || process.env.OPENCODE_V2_BINARY || "opencode", values["with-plugin"] ? withPlugin() : {});
}
