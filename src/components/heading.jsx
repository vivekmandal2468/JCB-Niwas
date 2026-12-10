import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const SIZE_CLASSES = {
  display:
    "text-[42px] sm:text-[54px] font-bold leading-[1.06] tracking-[-0.035em] text-[#161513] dark:text-white",
  section:
    "text-[20px] sm:text-[24px] font-semibold leading-[1.3] tracking-[-0.02em] text-[#161513] dark:text-white",
  sub:
    "text-[17px] font-semibold leading-[1.41] tracking-[-0.015em] text-[#161513] dark:text-[#FAFAFA]",
};

/**
 * Reusable heading component aligned with DESIGN-subhan.md typography
 * (Inter, 42px mobile / 54px desktop display) and dual-theme ink colors.
 */
export function Heading({
  as: Tag = "h1",
  size = "display",
  className,
  children,
  ...props
}) {
  return (
    <Tag className={cn(SIZE_CLASSES[size] ?? SIZE_CLASSES.display, className)} {...props}>
      {children}
    </Tag>
  );
}
