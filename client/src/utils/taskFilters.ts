import type { Task, TaskStatus } from "../types";
import type { Translations } from "../i18n";

/**
 * Matches a task against a free-text search query across title, details, client, project, and #id.
 */
export function matchesTaskSearch(task: Task, searchQuery: string): boolean {
  const q = searchQuery.toLowerCase().trim();
  if (!q) return true;

  const matchTitle = task.title.toLowerCase().includes(q);
  const matchDetails = task.details ? task.details.toLowerCase().includes(q) : false;
  const matchClient = task.client
    ? task.client.name.toLowerCase().includes(q) ||
      Boolean(task.client.phone && task.client.phone.includes(q))
    : false;
  const matchProject = task.project
    ? task.project.name.toLowerCase().includes(q) ||
      task.project.code.toLowerCase().includes(q)
    : false;
  const cleanId = q.startsWith("#") ? q.slice(1) : q;
  const matchId = cleanId.length > 0 && String(task.id) === cleanId;

  return matchTitle || matchDetails || matchClient || matchProject || matchId;
}

/**
 * Formats a localized task type pill label.
 */
export function getTaskTypeLabel(
  type: string,
  t: (key: keyof Translations) => string
): string {
  switch (type) {
    case "bug":
      return `🐞 ${t("typeBug")}`;
    case "feature":
      return `✨ ${t("typeFeature")}`;
    case "tweak":
      return `⚡ ${t("typeTweak")}`;
    default:
      return `📞 ${t("typeSupport")}`;
  }
}

/**
 * Returns display metadata and styling classes for a task status badge.
 */
export function getTaskStatusBadge(
  status: TaskStatus,
  t: (key: keyof Translations) => string
): { label: string; icon: string; className: string } {
  switch (status) {
    case "in_progress":
      return {
        label: t("statusInProgress"),
        icon: "fa-solid fa-play",
        className: "bg-amber-500/15 text-amber-500 border-amber-500/30"
      };
    case "backlog":
      return {
        label: t("statusBacklog"),
        icon: "fa-solid fa-inbox",
        className: "bg-orange-500/15 text-orange-400 border-orange-500/30"
      };
    case "done":
      return {
        label: t("statusDone"),
        icon: "fa-solid fa-circle-check",
        className: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
      };
    default:
      return {
        label: t("statusNotStarted"),
        icon: "fa-regular fa-circle",
        className: "bg-sky-500/15 text-sky-400 border-sky-500/30"
      };
  }
}

/**
 * Returns completed tasks sorted from most recently completed to oldest.
 */
export function sortTasksByCompletedDesc(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const timeA = new Date(a.completedAt || a.updatedAt || a.createdAt).getTime();
    const timeB = new Date(b.completedAt || b.updatedAt || b.createdAt).getTime();
    return timeB - timeA;
  });
}
