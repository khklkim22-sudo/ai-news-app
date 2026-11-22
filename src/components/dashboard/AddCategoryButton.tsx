"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

const NAME_MAX = 30;
const DESCRIPTION_MAX = 200;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";
const inputBase =
  "w-full rounded-lg border px-3 py-2 text-sm placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

type FieldErrors = { name?: string; description?: string; form?: string };

/** 카테고리 바 끝의 [+ 카테고리 추가] 버튼과 팝오버 폼 (ui.md 3.3, 5.1) */
export default function AddCategoryButton() {
  const router = useRouter();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const busy = submitting || refreshing;

  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  function close() {
    setOpen(false);
    setName("");
    setDescription("");
    setErrors({});
    triggerRef.current?.focus();
  }

  // 열리면 이름 입력칸에 포커스, 바깥을 누르면 닫는다
  useEffect(() => {
    if (!open) return;
    nameRef.current?.focus();
    function onPointerDown(e: PointerEvent) {
      if (!wrapperRef.current?.contains(e.target as Node)) close();
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) {
      setErrors({ name: "이름을 입력해 주세요." });
      nameRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const message: string = body?.error ?? "카테고리를 추가하지 못했습니다.";
        const field = body?.field === "name" || body?.field === "description" ? body.field : "form";
        setErrors({ [field]: message });
        if (field === "name") nameRef.current?.focus();
        return;
      }
      startTransition(() => {
        router.refresh();
        close();
      });
    } catch {
      setErrors({ form: "서버에 연결하지 못했습니다. 네트워크를 확인해 주세요." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls={open ? formId : undefined}
        className={`rounded-full border border-dashed border-gray-300 px-4 py-1.5 text-sm text-gray-500 transition-colors hover:border-indigo-400 hover:text-indigo-600 ${focusRing}`}
      >
        + 카테고리 추가
      </button>

      {open && (
        <form
          id={formId}
          onSubmit={handleSubmit}
          noValidate
          aria-label="카테고리 추가"
          className="absolute left-0 z-20 mt-2 w-72 space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-lg"
        >
          <div className="space-y-1.5">
            <label htmlFor={`${formId}-name`} className="text-sm font-medium text-gray-700">
              이름
            </label>
            <input
              ref={nameRef}
              id={`${formId}-name`}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              maxLength={NAME_MAX}
              placeholder="예: 반도체/하드웨어"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? `${formId}-name-error` : undefined}
              className={`${inputBase} ${errors.name ? "border-red-400" : "border-gray-300"}`}
            />
            {errors.name && (
              <p id={`${formId}-name-error`} className="text-xs text-red-600">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`${formId}-desc`} className="text-sm font-medium text-gray-700">
              설명 <span className="font-normal text-gray-500">(선택)</span>
            </label>
            <input
              id={`${formId}-desc`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={DESCRIPTION_MAX}
              placeholder="Claude가 분류할 때 참고할 기준"
              aria-invalid={!!errors.description}
              aria-describedby={errors.description ? `${formId}-desc-error` : undefined}
              className={`${inputBase} ${errors.description ? "border-red-400" : "border-gray-300"}`}
            />
            {errors.description && (
              <p id={`${formId}-desc-error`} className="text-xs text-red-600">
                {errors.description}
              </p>
            )}
          </div>

          {errors.form && (
            <p role="alert" className="text-xs text-red-600">
              {errors.form}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={close}
              className={`rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 ${focusRing}`}
            >
              취소
            </button>
            <button
              type="submit"
              disabled={busy}
              className={`inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
            >
              {busy && (
                <span
                  aria-hidden
                  className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                />
              )}
              추가
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
