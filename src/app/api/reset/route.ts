import { execFileSync } from "child_process";
import { ok, fail, requireUserId } from "@/lib/http";

export async function POST() {
  try {
    await requireUserId();
    execFileSync(process.execPath, ["prisma/seed.mjs"], {
      cwd: process.cwd(),
      stdio: "pipe",
    });
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

