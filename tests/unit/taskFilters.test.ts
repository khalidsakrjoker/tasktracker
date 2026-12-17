import { describe, it, expect } from "vitest";
import {
  matchesTaskSearch,
  sortTasksByCompletedDesc,
  getTaskStatusBadge
} from "../../client/src/utils/taskFilters.js";
import type { Task } from "../../client/src/types/index.js";

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 1,
  title: "تصحيح عمولة المكنة الداخلية",
  details: "مبتنقصش من رصيد الحساب",
  type: "feature",
  priority: "P2",
  status: "today",
  projectId: 1,
  project: { id: 1, name: "كاش إكس", code: "CASHX", color: "#3B82F6", icon: "wallet" },
  clientId: 10,
  client: { id: 10, name: "أبانوب", phone: "01012345678" },
  createdAt: "2026-12-17T10:00:00.000Z",
  ...overrides
});

describe("taskFilters helpers", () => {
  it("matchesTaskSearch matches title, details, client, project, and #id", () => {
    const task = makeTask({ id: 42 });

    expect(matchesTaskSearch(task, "")).toBe(true);
    expect(matchesTaskSearch(task, "عمولة")).toBe(true);
    expect(matchesTaskSearch(task, "رصيد")).toBe(true);
    expect(matchesTaskSearch(task, "أبانوب")).toBe(true);
    expect(matchesTaskSearch(task, "0101234")).toBe(true);
    expect(matchesTaskSearch(task, "cashx")).toBe(true);
    expect(matchesTaskSearch(task, "#42")).toBe(true);
    expect(matchesTaskSearch(task, "42")).toBe(true);
    expect(matchesTaskSearch(task, "غير موجود")).toBe(false);
  });

  it("sortTasksByCompletedDesc sorts most recently completed first", () => {
    const older = makeTask({
      id: 1,
      status: "done",
      completedAt: "2026-12-15T10:00:00.000Z"
    });
    const newer = makeTask({
      id: 2,
      status: "done",
      completedAt: "2026-12-17T18:00:00.000Z"
    });
    const middle = makeTask({
      id: 3,
      status: "done",
      completedAt: "2026-12-16T12:00:00.000Z"
    });

    const sorted = sortTasksByCompletedDesc([older, newer, middle]);
    expect(sorted.map((t) => t.id)).toEqual([2, 3, 1]);
  });

  it("getTaskStatusBadge returns status metadata for every status", () => {
    const t = (key: string) => key;
    expect(getTaskStatusBadge("today", t as any).label).toBe("statusNotStarted");
    expect(getTaskStatusBadge("in_progress", t as any).label).toBe("statusInProgress");
    expect(getTaskStatusBadge("backlog", t as any).label).toBe("statusBacklog");
    expect(getTaskStatusBadge("done", t as any).label).toBe("statusDone");
  });
});
