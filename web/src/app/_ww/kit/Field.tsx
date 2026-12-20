import { useId, type InputHTMLAttributes } from "react";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  hint?: string;
  error?: string;
};

/** An input with a visible label, an optional hint and an optional error. */
export default function Field({ label, hint, error, className, ...input }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : "", error ? errorId : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className="ww-field">
      <label className="ww-field__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className={`ww-field__input${className ? ` ${className}` : ""}`}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        {...input}
      />
      {hint ? (
        <p className="ww-field__hint" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="ww-field__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
