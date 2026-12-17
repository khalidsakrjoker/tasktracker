import React, { useState, useMemo } from "react";
import { Task, Project, Client, TaskPriority, TaskType } from "../types";
import { useI18n } from "../i18n";
import {
  matchesTaskSearch,
  getTaskTypeLabel,
  sortTasksByCompletedDesc
} from "../utils/taskFilters";

type CompletionPeriod = "all" | "today" | "7d" | "30d";

interface CompletedTasksViewProps {
  tasks: Task[];
  projects: Project[];
  clients: Client[];
  onUpdateTaskStatus: (taskId: number, status: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: number) => void;
  onBackToFocus: () => void;
}

export const CompletedTasksView: React.FC<CompletedTasksViewProps> = ({
  tasks,
  projects,
  clients,
  onUpdateTaskStatus,
  onEditTask,
  onDeleteTask,
  onBackToFocus
}) => {
  const { t, lang } = useI18n();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<number | "all">("all");
  const [selectedClientId, setSelectedClientId] = useState<number | "all">("all");
  const [selectedPriority, setSelectedPriority] = useState<TaskPriority | "ALL">("ALL");
  const [selectedType, setSelectedType] = useState<TaskType | "all">("all");
  const [period, setPeriod] = useState<CompletionPeriod>("all");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const doneTasks = useMemo(
    () => sortTasksByCompletedDesc(tasks.filter((tk) => tk.status === "done")),
    [tasks]
  );

  // Summary counts for header cards
  const { doneTodayCount, done7DaysCount } = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

    let today = 0;
    let week = 0;
    for (const tk of doneTasks) {
      const ts = new Date(tk.completedAt || tk.updatedAt || tk.createdAt).getTime();
      if (ts >= startOfToday) today += 1;
      if (ts >= sevenDaysAgo) week += 1;
    }
    return { doneTodayCount: today, done7DaysCount: week };
  }, [doneTasks]);

  const matchesPeriod = (task: Task, activePeriod: CompletionPeriod): boolean => {
    if (activePeriod === "all") return true;
    const ts = new Date(task.completedAt || task.updatedAt || task.createdAt).getTime();
    const now = new Date();
    if (activePeriod === "today") {
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      return ts >= startOfToday;
    }
    if (activePeriod === "7d") {
      return ts >= now.getTime() - 7 * 24 * 60 * 60 * 1000;
    }
    return ts >= now.getTime() - 30 * 24 * 60 * 60 * 1000;
  };

  const matchesBaseFilters = (
    task: Task,
    opts?: { ignoreProject?: boolean }
  ): boolean => {
    if (!opts?.ignoreProject && selectedProjectId !== "all" && task.projectId !== selectedProjectId) {
      return false;
    }
    if (selectedClientId !== "all" && task.clientId !== selectedClientId) {
      return false;
    }
    if (selectedPriority !== "ALL" && task.priority !== selectedPriority) {
      return false;
    }
    if (selectedType !== "all" && task.type !== selectedType) {
      return false;
    }
    if (!matchesPeriod(task, period)) {
      return false;
    }
    if (!matchesTaskSearch(task, searchQuery)) {
      return false;
    }
    return true;
  };

  const completedByProject = useMemo(() => {
    const map: Record<number, number> = {};
    for (const tk of doneTasks) {
      if (matchesBaseFilters(tk, { ignoreProject: true })) {
        map[tk.projectId] = (map[tk.projectId] || 0) + 1;
      }
    }
    return map;
  }, [doneTasks, selectedClientId, selectedPriority, selectedType, period, searchQuery]);

  const completedByClient = useMemo(() => {
    const map: Record<number, number> = {};
    for (const tk of doneTasks) {
      if (tk.clientId) {
        map[tk.clientId] = (map[tk.clientId] || 0) + 1;
      }
    }
    return map;
  }, [doneTasks]);

  const filteredTasks = useMemo(
    () => doneTasks.filter((tk) => matchesBaseFilters(tk)),
    [doneTasks, selectedProjectId, selectedClientId, selectedPriority, selectedType, period, searchQuery]
  );

  const hasActiveFilters =
    selectedProjectId !== "all" ||
    selectedClientId !== "all" ||
    selectedPriority !== "ALL" ||
    selectedType !== "all" ||
    period !== "all" ||
    searchQuery.trim().length > 0;

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedProjectId("all");
    setSelectedClientId("all");
    setSelectedPriority("ALL");
    setSelectedType("all");
    setPeriod("all");
  };

  const formatCompletedDate = (task: Task) => {
    const raw = task.completedAt || task.updatedAt || task.createdAt;
    return new Date(raw).toLocaleString(lang === "ar" ? "ar-EG" : "en-US", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const totalProjectChipCount = Object.values(completedByProject).reduce((a, b) => a + b, 0);
  const projectChips = projects.filter(
    (p) => (completedByProject[p.id] || 0) > 0 || selectedProjectId === p.id
  );

  const periodOptions: Array<{ key: CompletionPeriod; label: string }> = [
    { key: "all", label: t("periodAll") },
    { key: "today", label: t("periodToday") },
    { key: "7d", label: t("period7Days") },
    { key: "30d", label: t("period30Days") }
  ];

  const handleConfirmDelete = (taskId: number) => {
    if (
      window.confirm(
        lang === "ar"
          ? "هل تريد بالتأكيد حذف هذه المهمة نهائياً؟"
          : "Are you sure you want to delete this task?"
      )
    ) {
      onDeleteTask(taskId);
    }
  };

  const getPriorityBadgeClass = (priority: TaskPriority) => {
    if (priority === "P1") return "bg-rose-500/20 text-rose-500 border-rose-500/30";
    if (priority === "P2") return "bg-amber-500/20 text-amber-500 border-amber-500/30";
    return "bg-emerald-500/20 text-emerald-500 border-emerald-500/30";
  };

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 max-w-full overflow-x-hidden">
      {/* Header Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-theme-card border border-theme-border shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500 text-xl shrink-0">
            <i className="fa-solid fa-circle-check"></i>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-bold text-theme-text">
                {t("completedTitle")}
              </h2>
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500">
                {doneTasks.length}
              </span>
            </div>
            <p className="text-xs text-theme-textMuted mt-1 max-w-2xl">
              {t("completedSubtitle")}
            </p>
          </div>
        </div>

        {/* Summary Counters + Back Button */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-between lg:justify-end">
          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-theme-elevated border border-theme-border text-center">
              <span className="block text-sm font-bold text-emerald-500 font-mono">{doneTodayCount}</span>
              <span className="text-[10px] text-theme-textMuted">{t("completedTodayStat")}</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-theme-elevated border border-theme-border text-center">
              <span className="block text-sm font-bold text-blue-400 font-mono">{done7DaysCount}</span>
              <span className="text-[10px] text-theme-textMuted">{t("completedWeekStat")}</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-theme-elevated border border-theme-border text-center">
              <span className="block text-sm font-bold text-theme-text font-mono">{doneTasks.length}</span>
              <span className="text-[10px] text-theme-textMuted">{t("completedTotalStat")}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToFocus}
            className="px-3.5 py-2 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/35 text-blue-400 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
          >
            <i className="fa-solid fa-bullseye text-xs"></i>
            <span>{t("backToFocusBtn")}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-theme-card/80 border border-theme-border rounded-2xl p-3 sm:p-4 space-y-2.5 shadow-xs">
        {/* Row 1: Search + Client + Type + Priority + View Mode */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <i className="fa-solid fa-magnifying-glass absolute start-3.5 top-1/2 -translate-y-1/2 text-xs text-theme-textMuted pointer-events-none"></i>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("completedSearchPlaceholder")}
              className="w-full bg-theme-input border border-theme-border rounded-xl ps-9 pe-9 py-2 text-xs text-theme-text placeholder-theme-textMuted focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-md hover:bg-theme-hover text-theme-textMuted hover:text-theme-text flex items-center justify-center transition"
              >
                <i className="fa-solid fa-xmark text-xs"></i>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Client Select */}
            <select
              value={selectedClientId === "all" ? "" : selectedClientId}
              onChange={(e) =>
                setSelectedClientId(e.target.value ? parseInt(e.target.value, 10) : "all")
              }
              className="bg-theme-input border border-theme-border text-xs rounded-xl px-3 py-2 text-theme-text focus:outline-none focus:border-purple-500"
            >
              <option value="">{t("filterAllClients")} ({clients.length})</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({completedByClient[c.id] || 0})
                </option>
              ))}
            </select>

            {/* Type Select */}
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as TaskType | "all")}
              className="bg-theme-input border border-theme-border text-xs rounded-xl px-3 py-2 text-theme-text focus:outline-none focus:border-cyan-500"
            >
              <option value="all">{t("filterAllTypes")}</option>
              <option value="bug">🐞 {t("typeBug")}</option>
              <option value="feature">✨ {t("typeFeature")}</option>
              <option value="tweak">⚡ {t("typeTweak")}</option>
              <option value="support">📞 {t("typeSupport")}</option>
            </select>

            {/* Priority Filter Pills */}
            <div className="flex items-center gap-1 bg-theme-elevated p-1 rounded-xl border border-theme-border">
              {(["ALL", "P1", "P2", "P3"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSelectedPriority(p)}
                  className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-all ${
                    selectedPriority === p
                      ? "bg-emerald-600 text-white font-bold shadow-xs"
                      : "text-theme-textMuted hover:text-theme-text"
                  }`}
                >
                  {p === "ALL" ? t("filterAll") : p}
                </button>
              ))}
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 bg-theme-elevated p-1 rounded-xl border border-theme-border">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                  viewMode === "cards"
                    ? "bg-theme-card text-emerald-500 shadow-xs font-bold"
                    : "text-theme-textMuted hover:text-theme-text"
                }`}
              >
                <i className="fa-solid fa-grip text-[11px]"></i>
                <span className="hidden sm:inline">{lang === "ar" ? "بطاقات" : "Cards"}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                  viewMode === "table"
                    ? "bg-theme-card text-emerald-500 shadow-xs font-bold"
                    : "text-theme-textMuted hover:text-theme-text"
                }`}
              >
                <i className="fa-solid fa-table-list text-[11px]"></i>
                <span className="hidden sm:inline">{t("tableView")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Project Quick Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 pt-1.5 border-t border-theme-border/50 max-w-full">
          <span className="text-[11px] text-theme-textMuted font-medium me-1 flex items-center gap-1 shrink-0 whitespace-nowrap">
            <i className="fa-solid fa-folder-tree text-blue-400 text-[10px]"></i>
            <span>{t("filterByProject")}:</span>
          </span>

          <button
            type="button"
            onClick={() => setSelectedProjectId("all")}
            className={`shrink-0 whitespace-nowrap text-[11px] px-2.5 py-1 rounded-lg border font-medium transition-all ${
              selectedProjectId === "all"
                ? "bg-theme-elevated border-emerald-500 text-emerald-500 font-bold shadow-xs"
                : "bg-theme-input border-theme-border text-theme-textMuted hover:text-theme-text"
            }`}
          >
            {t("filterAllProjects")} ({totalProjectChipCount})
          </button>

          {projectChips.map((p) => {
            const isSelected = selectedProjectId === p.id;
            const count = completedByProject[p.id] || 0;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedProjectId(isSelected ? "all" : p.id)}
                className={`shrink-0 whitespace-nowrap text-[11px] px-2.5 py-1 rounded-lg border font-medium flex items-center gap-1.5 transition-all ${
                  isSelected
                    ? "bg-emerald-500/15 border-emerald-500 text-emerald-400 font-bold shadow-xs"
                    : "bg-theme-input border-theme-border text-theme-textSecondary hover:border-emerald-500/40 hover:text-theme-text"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: p.color }}
                ></span>
                <span>{p.name}</span>
                <span className="text-[10px] font-mono opacity-80">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Row 3: Completion Period Filter + Stats & Reset */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1.5 border-t border-theme-border/40">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 max-w-full">
            <span className="text-[11px] text-theme-textMuted font-medium me-1 flex items-center gap-1 shrink-0 whitespace-nowrap">
              <i className="fa-regular fa-calendar-check text-emerald-400 text-[10px]"></i>
              <span>{t("completedAtLabel")}:</span>
            </span>

            {periodOptions.map((opt) => {
              const isSelected = period === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPeriod(opt.key)}
                  className={`shrink-0 whitespace-nowrap text-[11px] px-2.5 py-1 rounded-lg border font-medium transition-all ${
                    isSelected
                      ? "bg-emerald-500/15 border-emerald-500 text-emerald-400 font-bold shadow-xs"
                      : "bg-theme-input border-theme-border text-theme-textSecondary hover:text-theme-text"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 ms-auto shrink-0">
            <span className="text-[11px] text-theme-textMuted font-mono whitespace-nowrap">
              {t("showingTasks")} <strong className="text-emerald-500">{filteredTasks.length}</strong> {t("ofTotalTasks")} {doneTasks.length} {t("tasksWord")}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-[11px] px-2 py-0.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/30 transition flex items-center gap-1 font-semibold whitespace-nowrap"
              >
                <i className="fa-solid fa-rotate-left text-[10px]"></i>
                <span>{t("clearFilters")}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Area */}
      {filteredTasks.length === 0 ? (
        <div className="py-16 px-4 rounded-2xl bg-theme-card/50 border border-dashed border-theme-border text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-theme-elevated border border-theme-border flex items-center justify-center text-theme-textMuted text-2xl">
            <i className="fa-solid fa-clipboard-check"></i>
          </div>
          <p className="text-sm font-medium text-theme-textSecondary">{t("completedEmpty")}</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/30 text-blue-400 text-xs font-bold transition"
            >
              {t("clearFilters")}
            </button>
          )}
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredTasks.map((task) => {
            const priorityBorder =
              task.priority === "P1"
                ? "border-s-4 border-s-rose-500"
                : task.priority === "P2"
                ? "border-s-4 border-s-amber-500"
                : "border-s-4 border-s-emerald-500";

            return (
              <div
                key={task.id}
                className={`p-3.5 rounded-xl bg-theme-card border border-theme-border/80 hover:border-emerald-500/40 transition-all shadow-xs hover:shadow-md flex flex-col justify-between gap-2.5 ${priorityBorder}`}
              >
                <div className="space-y-2">
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md text-white shadow-xs shrink-0"
                        style={{ backgroundColor: task.project?.color || "#3B82F6" }}
                      >
                        {task.project?.name}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${getPriorityBadgeClass(task.priority)}`}
                      >
                        {task.priority}
                      </span>
                      <span className="text-[10px] text-theme-textMuted bg-theme-elevated px-1.5 py-0.5 rounded border border-theme-border shrink-0">
                        {getTaskTypeLabel(task.type, t)}
                      </span>
                    </div>

                    <span className="text-[10px] text-theme-textMuted font-mono shrink-0">
                      #{task.id}
                    </span>
                  </div>

                  {/* Title */}
                  <h3
                    onClick={() => onEditTask(task)}
                    className="text-xs sm:text-[13px] font-bold text-theme-text leading-snug hover:text-blue-500 transition-colors cursor-pointer"
                  >
                    {task.title}
                  </h3>

                  {/* Details */}
                  {task.details && (
                    <p
                      onClick={() => onEditTask(task)}
                      className="text-[11px] text-theme-textSecondary/90 line-clamp-2 leading-relaxed cursor-pointer hover:text-theme-text transition-colors"
                    >
                      {task.details}
                    </p>
                  )}

                  {/* Client + Completed Timestamp */}
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                    {task.client ? (
                      <div className="flex items-center gap-1.5 text-[11px] text-theme-textSecondary bg-theme-elevated/70 px-2 py-0.5 rounded-md border border-theme-border/60 truncate">
                        <i className="fa-solid fa-user-tie text-[9px] text-theme-textMuted"></i>
                        <span className="font-medium truncate">{task.client.name}</span>
                      </div>
                    ) : (
                      <div></div>
                    )}

                    <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                      <i className="fa-solid fa-check-double text-[9px]"></i>
                      <span>{formatCompletedDate(task)}</span>
                    </span>
                  </div>
                </div>

                {/* Reopen & Action Footer */}
                <div className="pt-2 border-t border-theme-border/60 flex items-center justify-between gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onUpdateTaskStatus(task.id, "today")}
                      title={t("reopenToToday")}
                      className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-blue-600/15 hover:bg-blue-600/25 text-blue-400 border border-blue-500/35 transition flex items-center gap-1 cursor-pointer"
                    >
                      <i className="fa-solid fa-rotate-left text-[9px]"></i>
                      <span>{t("reopenToToday")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpdateTaskStatus(task.id, "in_progress")}
                      title={t("reopenAndStart")}
                      className="px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-500 border border-amber-500/35 transition flex items-center gap-1 cursor-pointer"
                    >
                      <i className="fa-solid fa-play text-[9px]"></i>
                      <span>{t("reopenAndStart")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpdateTaskStatus(task.id, "backlog")}
                      title={t("reopenToBacklog")}
                      className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-theme-elevated hover:bg-orange-500/15 text-theme-textSecondary hover:text-orange-400 border border-theme-border transition flex items-center gap-1 cursor-pointer"
                    >
                      <i className="fa-solid fa-inbox text-[9px]"></i>
                      <span>{t("reopenToBacklog")}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      title={t("editTaskBtn")}
                      className="w-7 h-7 rounded-lg bg-theme-elevated hover:bg-blue-500/15 text-theme-textMuted hover:text-blue-500 border border-theme-border flex items-center justify-center transition text-xs"
                    >
                      <i className="fa-solid fa-pen-to-square"></i>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleConfirmDelete(task.id)}
                      title={t("deleteTask")}
                      className="w-7 h-7 rounded-lg bg-theme-elevated hover:bg-rose-500/20 text-theme-textMuted hover:text-rose-500 border border-theme-border flex items-center justify-center transition text-xs"
                    >
                      <i className="fa-regular fa-trash-can"></i>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* High-Density Table Mode */
        <div className="rounded-xl overflow-x-auto border border-theme-border bg-theme-card shadow-sm">
          <table className="w-full text-start text-xs">
            <thead className="bg-theme-elevated text-theme-textMuted uppercase font-semibold border-b border-theme-border">
              <tr>
                <th className="py-3 px-4">{t("thTask")}</th>
                <th className="py-3 px-4">{t("projectLabel").replace(" *", "")}</th>
                <th className="py-3 px-4">{t("thPriority")}</th>
                <th className="py-3 px-4">{t("thType")}</th>
                <th className="py-3 px-4">{t("thClient")}</th>
                <th className="py-3 px-4">{t("completedAtLabel")}</th>
                <th className="py-3 px-4 text-center">{t("thActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-theme-borderSubtle">
              {filteredTasks.map((tk) => (
                <tr
                  key={tk.id}
                  onClick={() => onEditTask(tk)}
                  className="hover:bg-emerald-500/5 transition-colors cursor-pointer group"
                >
                  <td className="py-3 px-4 max-w-md">
                    <div className="flex flex-col">
                      <span className="font-semibold text-theme-text group-hover:text-blue-500 transition-colors">
                        {tk.title}
                      </span>
                      {tk.details && (
                        <span className="text-[11px] text-theme-textMuted line-clamp-1 mt-0.5">
                          {tk.details}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-md text-white"
                      style={{ backgroundColor: tk.project?.color || "#3B82F6" }}
                    >
                      {tk.project?.name}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getPriorityBadgeClass(tk.priority)}`}
                    >
                      {tk.priority}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-theme-textSecondary">
                    {getTaskTypeLabel(tk.type, t)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-theme-textSecondary">
                    {tk.client?.name || "—"}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-emerald-400">
                    {formatCompletedDate(tk)}
                  </td>
                  <td
                    className="py-3 px-4 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateTaskStatus(tk.id, "today")}
                        title={t("reopenToToday")}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-blue-600/15 hover:bg-blue-600/25 text-blue-400 border border-blue-500/35 transition flex items-center gap-1"
                      >
                        <i className="fa-solid fa-rotate-left text-[9px]"></i>
                        <span>{t("reopenToToday")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateTaskStatus(tk.id, "in_progress")}
                        title={t("reopenAndStart")}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-500 border border-amber-500/35 transition flex items-center gap-1"
                      >
                        <i className="fa-solid fa-play text-[9px]"></i>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateTaskStatus(tk.id, "backlog")}
                        title={t("reopenToBacklog")}
                        className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-theme-elevated hover:bg-orange-500/15 text-theme-textSecondary hover:text-orange-400 border border-theme-border transition flex items-center gap-1"
                      >
                        <i className="fa-solid fa-inbox text-[9px]"></i>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditTask(tk)}
                        title={t("editTaskBtn")}
                        className="w-7 h-7 rounded-lg bg-theme-elevated hover:bg-blue-500/15 text-theme-textMuted hover:text-blue-500 border border-theme-border flex items-center justify-center transition text-xs"
                      >
                        <i className="fa-solid fa-pen-to-square"></i>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(tk.id)}
                        title={t("deleteTask")}
                        className="w-7 h-7 rounded-lg bg-theme-elevated hover:bg-rose-500/20 text-theme-textMuted hover:text-rose-500 border border-theme-border flex items-center justify-center transition text-xs"
                      >
                        <i className="fa-regular fa-trash-can"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
