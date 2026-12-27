import * as React from "react";
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

type ContainerTag = "div" | "main" | "section" | "article" | "header" | "footer";

export interface ContainerProps extends React.HTMLAttributes<HTMLElement> {
  as?: ContainerTag;
  children: React.ReactNode;
}

/**
 * Centered layout wrapper matching DESIGN-subhan.md (680px max width, 16px gutter).
 * Wraps page content so desktop keeps balanced side margins while mobile fills cleanly.
 */
export function Container({
  as: Tag = "div",
  className,
  children,
  ...props
}: ContainerProps) {
  return (
    <Tag
      className={cn("mx-auto w-full max-w-[680px] px-5 sm:px-6", className)}
      {...props}
    >
      {children}
    </Tag>
  );
}
