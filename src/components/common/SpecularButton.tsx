import React, { type CSSProperties, type ReactNode } from "react";

/**
 * SpecularButton — Pure-CSS high-contrast pill button (hakadao.cc style).
 *
 * Zero JS pointer listeners, zero Canvas2D/rAF overhead. Hover/focus/active
 * states render a crisp separated white outer outline ring around the pill
 * while keeping the button firmly planted (no vertical bounce).
 */
export interface SpecularButtonProps {
  children: ReactNode;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
  title?: string;
  "aria-label"?: string;
  variant?: "glass" | "cta";
  className?: string;
  style?: CSSProperties;
  type?: "button" | "submit" | "reset";
}

export const SpecularButton: React.FC<SpecularButtonProps> = ({
  children,
  href,
  target,
  rel,
  onClick,
  title,
  "aria-label": ariaLabel,
  variant = "glass",
  className = "",
  style,
  type = "button",
}) => {
  const cls = `specular-btn specular-btn--${variant}${className ? ` ${className}` : ""}`;
  const inner = <span className="specular-btn__content">{children}</span>;

  if (href) {
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        onClick={onClick}
        title={title}
        aria-label={ariaLabel}
        className={cls}
        style={style}
      >
        {inner}
      </a>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      title={title}
      aria-label={ariaLabel}
      className={cls}
      style={style}
    >
      {inner}
    </button>
  );
};

export default SpecularButton;
