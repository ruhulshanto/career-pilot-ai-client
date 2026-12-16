"use client";

import { useState, type ReactNode } from "react";
import { Check, ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";

export type RecordFieldSpec = {
  key: string;
  label: string;
  placeholder: string;
  multiline?: boolean;
  fullWidth?: boolean;
};

export function SettingsSubGroup({
  title,
  description,
  badge,
  children,
}: {
  title: string;
  description?: string;
  badge?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border/75 bg-card/60 p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-border/60 pb-3.5">
        <div>
          <h3 className="mb-0 text-sm font-semibold text-foreground">{title}</h3>
          {description ? (
            <p className="mb-0 mt-0.5 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {badge ? (
          <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            {badge}
          </span>
        ) : null}
      </div>
      <div className="grid gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}

export function ProfileField({
  label,
  labelAction,
  value,
  onChange,
  placeholder,
  hint,
  type = "text",
  maxLength,
  disabled,
  readOnly,
  className,
}: {
  label: string;
  labelAction?: ReactNode;
  value?: string | number | null;
  onChange?: (value: string) => void;
  placeholder?: string;
  hint?: string;
  type?: string;
  maxLength?: number;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
}) {
  const stringValue = value === null || value === undefined ? "" : String(value);

  return (
    <div className={cn("space-y-1.5", className)}>
      {(label || labelAction || typeof maxLength === "number") && (
        <div className="flex items-center justify-between gap-2">
          {label ? (
            <label className="text-xs font-semibold text-foreground">{label}</label>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            {labelAction}
            {typeof maxLength === "number" ? (
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {stringValue.length}/{maxLength}
              </span>
            ) : null}
          </div>
        </div>
      )}
      <Input
        value={stringValue}
        type={type}
        maxLength={maxLength}
        disabled={disabled}
        readOnly={readOnly}
        placeholder={placeholder}
        onChange={(event) => onChange?.(event.target.value)}
        className={cn(
          "h-10 rounded-xl border-border/80 bg-background text-sm",
          readOnly && "cursor-not-allowed bg-muted/40 text-muted-foreground",
        )}
      />
      {hint ? <p className="mb-0 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function ProfileTextArea({
  label,
  value,
  onChange,
  placeholder,
  hint,
  maxLength,
  rows = 4,
}: {
  label: string;
  value?: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  maxLength?: number;
  rows?: number;
}) {
  const text = value ?? "";
  return (
    <div className="space-y-1.5 md:col-span-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-foreground">{label}</label>
        {typeof maxLength === "number" ? (
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {text.length}/{maxLength}
          </span>
        ) : null}
      </div>
      <textarea
        rows={rows}
        maxLength={maxLength}
        value={text}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full resize-y rounded-xl border border-border/80 bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
      />
      {hint ? <p className="mb-0 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function SwitchControl({
  checked,
  onCheckedChange,
  disabled,
  label,
}: {
  checked: boolean;
  onCheckedChange: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onCheckedChange}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        checked
          ? "border-primary bg-primary"
          : "border-border bg-muted",
      )}
    >
      <span
        className={cn(
          "pointer-events-none block h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
          checked ? "translate-x-5" : "translate-x-1",
        )}
      />
    </button>
  );
}

export function ProfileTagEditor({
  title,
  description,
  items,
  value,
  onValueChange,
  placeholder,
  suggestions = [],
  onAdd,
  onQuickAdd,
  onRemove,
}: {
  title: string;
  description?: string;
  items: string[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  suggestions?: string[];
  onAdd: () => void;
  onQuickAdd: (item: string) => void;
  onRemove: (item: string) => void;
}) {
  const remainingSuggestions = suggestions.filter(
    (s) => !items.some((existing) => existing.toLowerCase() === s.toLowerCase()),
  );

  return (
    <section className="rounded-2xl border border-border/75 bg-card/60 p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-border/60 pb-3.5">
        <div>
          <h3 className="mb-0 text-sm font-semibold text-foreground">{title}</h3>
          {description ? (
            <p className="mb-0 mt-0.5 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
        <span className="rounded-full border border-border/70 bg-muted/50 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
          {items.length} added
        </span>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Input
            value={value}
            onChange={(event) => onValueChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onAdd();
              }
            }}
            placeholder={placeholder}
            className="h-10 rounded-xl border-border/80 bg-background text-sm"
          />
          <Button
            type="button"
            variant="outline"
            className="h-10 shrink-0 rounded-xl px-4 text-xs font-semibold"
            onClick={onAdd}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add
          </Button>
        </div>

        {items.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {items.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 py-1 pl-3 pr-2 text-xs font-medium text-primary"
              >
                <span>{item}</span>
                <button
                  type="button"
                  aria-label={`Remove ${item}`}
                  onClick={() => onRemove(item)}
                  className="rounded-full p-0.5 transition-colors hover:bg-primary/20"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="mb-0 text-xs text-muted-foreground">
            No items added yet. Type above and press Enter or pick a suggestion below.
          </p>
        )}

        {remainingSuggestions.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border/50 pt-3">
            <span className="mr-1 text-[11px] font-medium text-muted-foreground">
              Quick add:
            </span>
            {remainingSuggestions.slice(0, 8).map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onQuickAdd(suggestion)}
                className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                <Plus className="h-2.5 w-2.5" />
                {suggestion}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function StructuredRecordEditor({
  title,
  description,
  items,
  fields,
  emptyLabel,
  onAdd,
  onUpdate,
  onRemove,
}: {
  title: string;
  description: string;
  items: Array<Record<string, string>>;
  fields: RecordFieldSpec[];
  emptyLabel: string;
  onAdd: (value: Record<string, string>) => void;
  onUpdate: (index: number, value: Record<string, string>) => void;
  onRemove: (index: number) => void;
}) {
  const [draftRecord, setDraftRecord] = useState<Record<string, string>>({});
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const resetForm = () => {
    setDraftRecord({});
    setEditingIndex(null);
  };

  const handleSubmit = () => {
    const cleaned = Object.fromEntries(
      Object.entries(draftRecord)
        .map(([k, v]) => [k, v.trim()])
        .filter(([, v]) => v.length > 0),
    );
    if (Object.keys(cleaned).length === 0) return;

    if (editingIndex !== null) {
      onUpdate(editingIndex, cleaned);
    } else {
      onAdd(cleaned);
    }
    resetForm();
  };

  return (
    <section className="rounded-2xl border border-border/75 bg-card/60 p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-border/60 pb-3.5">
        <div>
          <h3 className="mb-0 text-sm font-semibold text-foreground">{title}</h3>
          <p className="mb-0 mt-0.5 text-xs text-muted-foreground">{description}</p>
        </div>
        <span className="rounded-full border border-border/70 bg-muted/50 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
          {items.length} saved
        </span>
      </div>

      {/* Structured Child Field Inputs */}
      <div className="rounded-xl border border-border/70 bg-background/60 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="mb-0 text-xs font-semibold text-foreground">
            {editingIndex !== null ? `Editing ${title.slice(0, -1) || title} #${editingIndex + 1}` : `Add new entry`}
          </p>
          {editingIndex !== null ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 rounded-lg px-2 text-xs text-muted-foreground"
              onClick={resetForm}
            >
              Cancel edit
            </Button>
          ) : null}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {fields.map((field) => (
            <div
              key={field.key}
              className={cn("space-y-1.5", field.fullWidth && "md:col-span-2")}
            >
              <label className="text-[11px] font-semibold text-muted-foreground">
                {field.label}
              </label>
              {field.multiline ? (
                <textarea
                  rows={2}
                  value={draftRecord[field.key] ?? ""}
                  placeholder={field.placeholder}
                  onChange={(event) =>
                    setDraftRecord((current) => ({
                      ...current,
                      [field.key]: event.target.value,
                    }))
                  }
                  className="w-full resize-y rounded-xl border border-border/80 bg-background px-3 py-2 text-xs text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                />
              ) : (
                <Input
                  value={draftRecord[field.key] ?? ""}
                  placeholder={field.placeholder}
                  onChange={(event) =>
                    setDraftRecord((current) => ({
                      ...current,
                      [field.key]: event.target.value,
                    }))
                  }
                  className="h-9 rounded-xl border-border/80 bg-background text-xs"
                />
              )}
            </div>
          ))}
        </div>

        <div className="mt-3 flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 rounded-xl px-4 text-xs font-semibold"
            onClick={handleSubmit}
          >
            {editingIndex !== null ? (
              <>
                <Check className="mr-1.5 h-3.5 w-3.5 text-primary" />
                Update entry
              </>
            ) : (
              <>
                <Plus className="mr-1.5 h-3.5 w-3.5 text-primary" />
                Add to {title.toLowerCase()}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Existing Saved Child Entries */}
      {items.length === 0 ? (
        <p className="mb-0 mt-4 text-center text-xs text-muted-foreground">{emptyLabel}</p>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {items.map((item, index) => {
            const heading = String(item.title ?? item.school ?? item.degree ?? "Entry");
            const subheadingParts = [
              item.degree,
              item.fieldOfStudy,
              item.issuer,
              item.role,
              item.startYear && item.year
                ? `${item.startYear} - ${item.year}`
                : item.year || item.duration || item.issueDate,
              item.grade ? `GPA: ${item.grade}` : "",
              item.credentialId ? `ID: ${item.credentialId}` : "",
            ].filter(Boolean);

            const bodyText = item.description || item.highlights || "";
            const url = item.url || "";
            const techTokens = (item.technologies || "")
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean);

            return (
              <div
                key={`${title}-${index}`}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors",
                  editingIndex === index
                    ? "border-primary/40 bg-primary/[0.04]"
                    : "border-border/70 bg-background/50",
                )}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="mb-0 truncate text-sm font-semibold text-foreground">
                        {heading}
                      </p>
                      {subheadingParts.length > 0 ? (
                        <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                          {subheadingParts.join(" · ")}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Edit ${heading}`}
                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                        onClick={() => {
                          setEditingIndex(index);
                          setDraftRecord({ ...item });
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Delete ${heading}`}
                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          if (editingIndex === index) resetForm();
                          onRemove(index);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {bodyText ? (
                    <p className="mb-0 text-xs leading-relaxed text-muted-foreground">
                      {bodyText}
                    </p>
                  ) : null}
                </div>

                {(techTokens.length > 0 || url) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                    <div className="flex flex-wrap gap-1">
                      {techTokens.slice(0, 4).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground/85"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                    {url ? (
                      <a
                        href={/^https?:\/\//i.test(url) ? url : `https://${url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                      >
                        Open link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
