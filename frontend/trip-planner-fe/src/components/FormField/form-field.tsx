import type { ReactNode } from "react";
import { cn } from "cn";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string | null;
  children: ReactNode;
  className?: string;
}

export default function FormField({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={htmlFor} className="block text-sm text-gray-500">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-sm text-brand-danger">{error}</p>
      ) : hint ? (
        <p className="text-sm text-gray-400">{hint}</p>
      ) : null}
    </div>
  );
}
