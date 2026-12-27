type Send = (line: string) => void;
export declare function createBridge(toClient: Send, toAgent: Send): {
    client: (line: string) => void;
    agent: (line: string) => void;
    capture: (payload: string) => void;
};
export {};
