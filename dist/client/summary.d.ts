import type { Report } from "./report.ts";
export interface ContextUsage {
    total: number;
    limit: number | null;
    model: string;
}
/** Keep the observed total separate from the estimate; never scale source counts. */
export declare function usageSummary(report: Report | null, reported?: ContextUsage | null): {
    reported: boolean;
    percentage: number | null;
    difference: number | null;
    modelMismatch: boolean;
    total: number;
    limit: number | null;
    model: string;
} | null;
