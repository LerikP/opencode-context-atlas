/** Keep the observed total separate from the estimate; never scale source counts. */
export function usageSummary(report, reported) {
    const snapshot = report?.snapshot;
    const value = reported ?? (snapshot ? { total: snapshot.total, model: snapshot.model, limit: report?.limit ?? null } : null);
    if (!value)
        return null;
    const modelMismatch = !!reported && !!snapshot && reported.model !== snapshot.model;
    return { ...value, reported: !!reported,
        percentage: value.limit ? Math.round(value.total / value.limit * 100) : null,
        difference: reported && snapshot && !modelMismatch ? reported.total - snapshot.total : null,
        modelMismatch,
    };
}
