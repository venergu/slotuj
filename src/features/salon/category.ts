export type Category = "barber" | "hairdresser" | "beauty" | "nails" | "massage";

export const CATEGORIES: readonly Category[] = [
  "barber",
  "hairdresser",
  "beauty",
  "nails",
  "massage",
];

export const CATEGORY_NAME: Record<Category, string> = {
  barber: "Barber",
  hairdresser: "Fryzjer",
  beauty: "Kosmetyka",
  nails: "Paznokcie",
  massage: "Masaż",
};
