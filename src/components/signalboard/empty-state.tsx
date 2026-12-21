import * as React from "react"
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react"

import { cn } from "~/lib/utils"
import { Button } from "~/components/ui/button"

/** 🎨 Empty state: one title line, one sentence and one action */
export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  /** 🎨 Optional second, less prominent action. */
  secondaryActionLabel?: string
  onSecondaryAction?: () => void
}

export function EmptyState({
  title = "暂无信号",
  description = "当前筛选条件下没有可显示的条目。",
  actionLabel = "清除筛选",
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-card border border-dashed border-line-strong bg-soft/35 px-6 py-14 text-center",
        className,
      )}
      {...props}
    >
      <span className="grid size-9 place-items-center rounded-control border border-line bg-soft text-muted">
        <Inbox className="size-4 stroke-[1.4]" aria-hidden />
      </span>
      <span className="text-panel font-medium text-ink">{title}</span>
      <span className="max-w-[34ch] text-dense leading-relaxed text-ink-2">{description}</span>
      {onAction || onSecondaryAction
        ? (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {onAction
                ? (
                    <Button variant="default" size="sm" onClick={onAction}>
                      {actionLabel}
                    </Button>
                  )
                : null}
              {onSecondaryAction
                ? (
                    <Button variant="ghost" size="sm" onClick={onSecondaryAction}>
                      {secondaryActionLabel}
                    </Button>
                  )
                : null}
            </div>
          )
        : null}
    </div>
  )
}

/** 🎨 Error state: one page-level message plus retry; never repeated inside every card */
export interface ErrorStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string
  description?: string
  actionLabel?: string
  onRetry?: () => void
  stale?: boolean
}

export function ErrorState({
  title = "拉取失败",
  description = "无法拉取最新信号。",
  actionLabel = "重试",
  onRetry,
  stale,
  className,
  ...props
}: ErrorStateProps) {
  return (
    <div
      data-tone="error"
      className={cn(
        "flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-card border border-dashed border-line-strong bg-soft/35 px-6 py-14 text-center",
        className,
      )}
      role="alert"
      {...props}
    >
      <span className="grid size-9 place-items-center rounded-control border border-down/30 bg-down/10 text-down">
        <AlertTriangle className="size-4 stroke-[1.4]" aria-hidden />
      </span>
      <span className="text-panel font-medium text-ink">{title}</span>
      <span className="max-w-[38ch] text-dense leading-relaxed text-ink-2">
        {stale ? `${description}当前显示的是上一次成功拉取的数据。` : description}
      </span>
      {onRetry
        ? (
            <Button variant="default" size="sm" onClick={onRetry}>
              <RefreshCw className="size-3.5 stroke-[1.5]" aria-hidden />
              {actionLabel}
            </Button>
          )
        : null}
    </div>
  )
}

/** 🎨 Stale container: old data stays visible but dimmed and non-interactive */
export function StaleOverlay({
  stale,
  children,
  className,
}: {
  stale?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn(stale && "pointer-events-none opacity-40", className)} aria-busy={stale || undefined}>
      {children}
    </div>
  )
}
