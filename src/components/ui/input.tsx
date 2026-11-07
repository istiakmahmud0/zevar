import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

const fieldClasses =
  "w-full rounded-none border border-line bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-emerald-900 focus:outline-none";

function FieldError({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-1 text-xs text-red-600">
      {error}
    </p>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export function Input({ error, className, ...rest }: InputProps) {
  return (
    <div>
      <input className={cn(fieldClasses, className)} aria-invalid={error ? true : undefined} {...rest} />
      <FieldError error={error} />
    </div>
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
  children: ReactNode;
}

export function Select({ error, className, children, ...rest }: SelectProps) {
  return (
    <div>
      <select
        className={cn(fieldClasses, "appearance-none pr-10", className)}
        aria-invalid={error ? true : undefined}
        {...rest}
      >
        {children}
      </select>
      <FieldError error={error} />
    </div>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export function Textarea({ error, className, ...rest }: TextareaProps) {
  return (
    <div>
      <textarea
        className={cn(fieldClasses, "min-h-28 resize-y", className)}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      <FieldError error={error} />
    </div>
  );
}
