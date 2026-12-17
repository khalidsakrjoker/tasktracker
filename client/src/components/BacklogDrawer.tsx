import React, { useState, useMemo } from "react";
import { Task } from "../types";
import { useI18n } from "../i18n";
import { parseImageUrls } from "../utils/imageCompressor";
import { matchesTaskSearch, getTaskTypeLabel } from "../utils/taskFilters";
import { TaskAudioPlayer } from "./TaskAudioPlayer";

interface BacklogDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  onUpdateTaskStatus: (taskId: number, status: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: number) => void;
  onPreviewImage: (images: string[] | string, indexOrTitle?: number | string, title?: string) => void;
}

export const BacklogDrawer: React.FC<BacklogDrawerProps> = ({
  isOpen,
  onClose,
  tasks,
  onUpdateTaskStatus,
  onEditTask,
  onDeleteTask,
  onPreviewImage
}) => {
  const { t, lang } = useI18n();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<number | "all">("all");

  const projectsInBacklog = useMemo(() => {
    const map = new Map<number, { id: number; name: string; color: string; count: number }>();
    for (const tk of tasks) {
      if (!tk.project) continue;
      const existing = map.get(tk.project.id);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(tk.project.id, {
          id: tk.project.id,
          name: tk.project.name,
          color: tk.project.color,
          count: 1
        });
      }
    }
    return Array.from(map.values());
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((tk) => {
      if (selectedProjectId !== "all" && tk.projectId !== selectedProjectId) return false;
      if (!matchesTaskSearch(tk, searchQuery)) return false;
      return true;
    });
  }, [tasks, selectedProjectId, searchQuery]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-xl bg-theme-card border-x border-theme-border h-full flex flex-col justify-between shadow-2xl p-6 overflow-y-auto">
        <div className="space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-theme-border">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 text-base">
                <i className="fa-solid fa-inbox"></i>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-theme-text">{t("backlogDrawerTitle")}</h2>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500">
                    {tasks.length}
                  </span>
                </div>
                <p className="text-xs text-theme-textMuted mt-0.5">
                  {t("backlogDrawerSubtitle")}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-theme-elevated hover:bg-theme-hover border border-theme-border flex items-center justify-center text-theme-textMuted hover:text-theme-text transition"
            >
              <i className="fa-solid fa-xmark text-sm"></i>
            </button>
          </div>

          {/* Quick Search & Project Chips inside Backlog Drawer */}
          {tasks.length > 0 && (
            <div className="space-y-2">
              <div className="relative">
                <i className="fa-solid fa-magnifying-glass absolute start-3 top-1/2 -translate-y-1/2 text-[11px] text-theme-textMuted pointer-events-none"></i>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("backlogSearchPlaceholder")}
                  className="w-full bg-theme-input border border-theme-border rounded-xl ps-8 pe-8 py-2 text-xs text-theme-text placeholder-theme-textMuted focus:outline-none focus:border-amber-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 text-theme-textMuted hover:text-theme-text text-xs"
                  >
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                )}
              </div>

              {projectsInBacklog.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedProjectId("all")}
                    className={`shrink-0 whitespace-nowrap text-[11px] px-2.5 py-1 rounded-lg border font-medium transition ${
                      selectedProjectId === "all"
                        ? "bg-amber-500/15 border-amber-500 text-amber-500 font-bold"
                        : "bg-theme-input border-theme-border text-theme-textMuted hover:text-theme-text"
                    }`}
                  >
                    {t("filterAllProjects")} ({tasks.length})
                  </button>
                  {projectsInBacklog.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProjectId(selectedProjectId === p.id ? "all" : p.id)}
                      className={`shrink-0 whitespace-nowrap text-[11px] px-2.5 py-1 rounded-lg border font-medium flex items-center gap-1.5 transition ${
                        selectedProjectId === p.id
                          ? "bg-amber-500/15 border-amber-500 text-amber-500 font-bold"
                          : "bg-theme-input border-theme-border text-theme-textSecondary hover:text-theme-text"
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }}></span>
                      <span>{p.name}</span>
                      <span className="text-[10px] font-mono opacity-80">({p.count})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tasks List */}
          {tasks.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-theme-elevated border border-theme-border flex items-center justify-center text-theme-textMuted text-2xl">
                <i className="fa-solid fa-box-open"></i>
              </div>
              <p className="text-sm font-medium text-theme-textSecondary">{t("backlogEmpty")}</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-xs text-theme-textMuted">{t("noMatchingTasks")}</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[calc(100vh-250px)] overflow-y-auto pr-1">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="p-4 rounded-xl bg-theme-elevated/70 border border-theme-border hover:border-amber-500/40 transition-all shadow-xs space-y-3"
                >
                  {/* Top Bar: Project + Priority + Type */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-md text-white shadow-xs"
                        style={{ backgroundColor: task.project?.color || "#3B82F6" }}
                      >
                        {task.project?.name}
                      </span>
                      <span className="text-[10px] text-theme-textSecondary bg-theme-card px-1.5 py-0.5 rounded border border-theme-border">
                        {getTaskTypeLabel(task.type, t)}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          task.priority === "P1"
                            ? "bg-rose-500/20 text-rose-500 border border-rose-500/30"
                            : task.priority === "P2"
                            ? "bg-amber-500/20 text-amber-600 border border-amber-500/30"
                            : "bg-emerald-500/20 text-emerald-600 border border-emerald-500/30"
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>

                    <div className="text-[11px] text-theme-textMuted font-medium flex items-center gap-1">
                      <i className="fa-regular fa-clock"></i>
                      <span>{task.estimatedMinutes || 30}{t("minAbbr")}</span>
                    </div>
                  </div>

                  {/* Title */}
                  <h3
                    onClick={() => onEditTask(task)}
                    className="text-sm font-semibold text-theme-text leading-snug cursor-pointer hover:text-blue-500 transition-colors"
                    title={lang === "ar" ? "انقر لعرض تفاصيل المهمة وملاحظاتها وصورها" : "Click to view task details, notes, and images"}
                  >
                    {task.title}
                  </h3>

                  {/* Details */}
                  {task.details && (
                    <p
                      onClick={() => onEditTask(task)}
                      className="text-xs text-theme-textSecondary line-clamp-2 bg-theme-card p-2 rounded-lg border border-theme-borderSubtle cursor-pointer hover:border-blue-500/40 transition-colors"
                      title={lang === "ar" ? "انقر لعرض التفاصيل" : "Click to view details"}
                    >
                      {task.details}
                    </p>
                  )}

                  {/* Voice Note Audio Player */}
                  {task.audioUrl && (
                    <div className="pt-0.5" onClick={(e) => e.stopPropagation()}>
                      <TaskAudioPlayer audioUrl={task.audioUrl} variant="compact" />
                    </div>
                  )}

                  {/* Image Thumbnail(s) */}
                  {(() => {
                    const images = parseImageUrls(task.imageUrl);
                    if (images.length === 1) {
                      return (
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={() => onPreviewImage(images, 0, task.title)}
                            className="relative w-14 h-9 rounded-md overflow-hidden border border-theme-borderSubtle hover:border-blue-500 transition cursor-zoom-in bg-black/20"
                          >
                            <img
                              src={images[0]}
                              alt={task.title}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          </button>
                        </div>
                      );
                    }
                    if (images.length > 1) {
                      return (
                        <div className="flex items-center gap-1.5">
                          {images.slice(0, 2).map((img, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => onPreviewImage(images, idx, task.title)}
                              className="relative w-12 h-9 rounded-md overflow-hidden border border-theme-borderSubtle hover:border-blue-500 transition cursor-zoom-in bg-black/20"
                            >
                              <img
                                src={img}
                                alt={`Thumb ${idx + 1}`}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => onPreviewImage(images, 0, task.title)}
                            className="px-1.5 py-1 rounded-md bg-blue-500/15 text-blue-400 border border-blue-500/30 text-[10px] font-mono font-bold flex items-center gap-1"
                          >
                            <i className="fa-regular fa-images text-[9px]"></i>
                            <span>{images.length}</span>
                          </button>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* Client */}
                  {task.client && (
                    <div className="flex items-center gap-2 text-xs text-theme-textSecondary bg-theme-card px-2 py-1 rounded border border-theme-borderSubtle">
                      <i className="fa-solid fa-user-tie text-[10px] text-theme-textMuted"></i>
                      <span className="font-medium">{task.client.name}</span>
                      {task.client.phone && (
                        <span className="text-[10px] text-theme-textMuted font-mono" dir="ltr">
                          {task.client.phone}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-theme-border">
                    <span className="text-[10px] text-theme-textMuted">
                      {new Date(task.createdAt).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {/* Move to Today Focus */}
                      <button
                        type="button"
                        onClick={() => onUpdateTaskStatus(task.id, "today")}
                        title={t("moveToToday")}
                        className="text-xs px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-500 border border-blue-500/40 font-bold transition-all flex items-center gap-1"
                      >
                        <i className="fa-solid fa-bolt-lightning text-[10px]"></i>
                        <span>{t("moveToToday")}</span>
                      </button>

                      {/* Start working immediately */}
                      <button
                        type="button"
                        onClick={() => onUpdateTaskStatus(task.id, "in_progress")}
                        title={t("startBtn")}
                        className="text-xs px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-500 border border-amber-500/40 font-semibold transition-all flex items-center gap-1"
                      >
                        <i className="fa-solid fa-play text-[10px]"></i>
                        <span className="hidden sm:inline">{t("startBtn")}</span>
                      </button>

                      {/* Edit */}
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        title={t("editTaskBtn")}
                        className="text-xs px-2 py-1 rounded-lg bg-theme-card hover:bg-blue-500/20 text-theme-textMuted hover:text-blue-500 border border-theme-border hover:border-blue-500/30 transition-all flex items-center justify-center"
                      >
                        <i className="fa-solid fa-pen-to-square"></i>
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(lang === "ar" ? "هل تريد بالتأكيد حذف هذه المهمة نهائياً؟" : "Are you sure you want to delete this task?")) {
                            onDeleteTask(task.id);
                          }
                        }}
                        title={t("deleteTask")}
                        className="text-xs px-2 py-1 rounded-lg bg-theme-card hover:bg-rose-500/20 text-theme-textMuted hover:text-rose-500 border border-theme-border hover:border-rose-500/30 transition-all flex items-center justify-center"
                      >
                        <i className="fa-regular fa-trash-can"></i>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
