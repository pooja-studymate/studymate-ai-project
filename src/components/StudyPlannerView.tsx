import React, { useEffect, useState } from "react";
import { CalendarCheck, Plus, Search, Trash2 } from "lucide-react";
import type { LearningMode, StudyTask } from "../types/study";
import { MODE_CONFIG } from "../data/studyConfig";

interface StudyPlannerViewProps {
  mode: LearningMode;
  dailyGoalTasks: number;
  tasks: StudyTask[];
  onAddTask: (task: Omit<StudyTask, "id" | "createdAt" | "completed">) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

export const StudyPlannerView: React.FC<StudyPlannerViewProps> = ({
  mode,
  dailyGoalTasks,
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const modeInfo = MODE_CONFIG[mode];
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState(modeInfo.subjects[0]);
  const [priority, setPriority] = useState<"high" | "medium" | "low">("medium");
  const [minutes, setMinutes] = useState(30);
  const [deadline, setDeadline] = useState(() => new Date().toISOString().slice(0, 10));
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!modeInfo.subjects.includes(subject)) {
      setSubject(modeInfo.subjects[0]);
    }
  }, [mode, modeInfo.subjects, subject]);

  const completedCount = tasks.filter((t) => t.completed).length;
  const totalMinutes = tasks.reduce((acc, t) => acc + t.minutes, 0);
  const completedMinutes = tasks
    .filter((t) => t.completed)
    .reduce((acc, t) => acc + t.minutes, 0);
  const progressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const filteredTasks = tasks.filter((t) => {
    if (filter === "pending" && t.completed) return false;
    if (filter === "completed" && !t.completed) return false;
    if (
      search.trim() &&
      !t.title.toLowerCase().includes(search.toLowerCase()) &&
      !t.subject.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask({
      title: title.trim(),
      subject,
      priority,
      minutes: Math.max(5, Number(minutes) || 25),
      deadline,
    });
    setTitle("");
  };

  return (
    <div className="space-y-6">
      {/* Progress Overview */}
      <section className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Study Planner
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Daily goal: {dailyGoalTasks} tasks · {completedMinutes} / {totalMinutes} planned
              minutes finished
            </p>
          </div>
          <div className="text-right">
            <span className="font-mono text-2xl font-bold text-cyan-600 tabular-nums dark:text-cyan-300">
              {progressPct}%
            </span>
            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {completedCount} of {tasks.length} tasks done
            </p>
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Add Goal Form */}
        <section className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md lg:col-span-4 dark:border-slate-800 dark:bg-slate-900/60">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Add Study Goal
          </h2>
          <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Task Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Revise Chapter 5 problem set"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {modeInfo.subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as "high" | "medium" | "low")}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Minutes
                </label>
                <input
                  type="number"
                  min={5}
                  max={360}
                  value={minutes}
                  onChange={(e) => setMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Deadline Date
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
            >
              <Plus className="h-4 w-4" />
              Add to Schedule
            </button>
          </form>
        </section>

        {/* Task List */}
        <section className="rounded-2xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md lg:col-span-8 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {(["all", "pending", "completed"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                    filter === tab
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter tasks..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
              <CalendarCheck className="mx-auto h-8 w-8 text-cyan-500" />
              <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                No tasks match this filter
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Add a new study goal on the left to organize your day.
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-200/80 dark:divide-slate-800">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 py-3.5"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => onToggleTask(task.id)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-500 focus:ring-cyan-500"
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          task.completed
                            ? "text-slate-400 line-through dark:text-slate-500"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {task.subject} ·{" "}
                        <span className="capitalize">{task.priority} priority</span> ·{" "}
                        <span className="font-mono tabular-nums">{task.minutes}m</span> · Due{" "}
                        <span className="font-mono tabular-nums">{task.deadline}</span>
                      </p>
                    </div>
                  </label>

                  <button
                    type="button"
                    aria-label="Delete study task"
                    onClick={() => onDeleteTask(task.id)}
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
