const variants = {
  wall: "bg-wall text-white font-bold",
  light: "bg-white text-ink font-bold",
  quiet: "border-[1.5px] border-line-strong bg-white text-ink font-semibold",
  outline: "border-[1.5px] border-wall text-wall font-bold",
  danger: "border-[1.5px] border-alarm bg-white text-alarm-text font-semibold",
} as const;

const sizes = {
  md: "min-h-11 px-4",
  lg: "min-h-14 px-7 text-[17px]",
} as const;

type ButtonLook = {
  variant: keyof typeof variants;
  size?: keyof typeof sizes;
};

export function buttonClass({ variant, size = "md" }: ButtonLook): string {
  return `inline-flex items-center justify-center rounded-lg ${sizes[size]} ${variants[variant]}`;
}
