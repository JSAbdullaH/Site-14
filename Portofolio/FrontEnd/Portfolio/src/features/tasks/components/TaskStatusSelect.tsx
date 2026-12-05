import { useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Select, SelectContent, SelectItem } from "@/components/ui/select";
import { updateTaskStatus } from "../api";
import { STATUS_LABEL } from "../types";
import type { Task, TaskStatus } from "../types";
import { t } from "@/i18n";

type Props = {
  task: Task;
  onChanged: (task: Task) => void;
  onError: (message: string) => void;
};

const ORDER: TaskStatus[] = ["todo", "in_progress", "done"];

const TONE: Record<TaskStatus, string> = {
  todo: "bg-secondary text-foreground/80",
  in_progress: "bg-info-bg text-info",
  done: "bg-ok-bg text-ok",
};

export default function TaskStatusSelect({ task, onChanged, onError }: Props) {
  const [busy, setBusy] = useState(false);

  async function change(status: TaskStatus) {
    if (status === task.status) return;
    setBusy(true);
    try {
      onChanged(await updateTaskStatus(task.id, status));
    } catch (err) {
      onError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Select value={task.status} disabled={busy} onValueChange={(v) => v && change(v as TaskStatus)}>
      <SelectPrimitive.Trigger
        aria-label={t("tasks.statusOf", { title: task.title })}
        className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full pe-2 ps-2.5 text-xs font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default ${TONE[task.status]} ${busy ? "opacity-60" : ""}`}
      >
        {STATUS_LABEL[task.status]}
        {busy ? <Loader2 className="size-3 animate-spin" /> : <ChevronDown className="size-3 opacity-70" />}
      </SelectPrimitive.Trigger>
      <SelectContent alignItemWithTrigger={false} align="start">
        {ORDER.map((s) => (
          <SelectItem key={s} value={s}>
            {STATUS_LABEL[s]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
