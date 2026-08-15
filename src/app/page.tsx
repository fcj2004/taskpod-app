import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { TaskPodApp } from "@/components/TaskPodApp";

export default async function Home() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  return <TaskPodApp />;
}

