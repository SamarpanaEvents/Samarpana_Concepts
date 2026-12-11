import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({ className, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const label = inputProps["aria-label"] || "Password";
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <input
        {...inputProps}
        aria-label={label}
        type={visible ? "text" : "password"}
        className={`${className} pe-12`}
      />
      <button
        type="button"
        onClick={() => setVisible((wasVisible) => !wasVisible)}
        aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
        className="absolute end-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink hover:bg-gold/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
      >
        <Icon size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
