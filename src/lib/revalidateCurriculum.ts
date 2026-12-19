import { revalidateTag } from "next/cache";

export function revalidateCurriculum() {
  try {
    (revalidateTag as any)("curriculum", { expire: 0 });
  } catch (e) {
    console.error("revalidateTag failed:", e);
  }
}