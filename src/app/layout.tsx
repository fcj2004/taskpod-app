import type { Metadata } from "next";
import { Providers } from "@/components/Providers";
import "./v3-base.css";
import "./v3-compat.css";

export const metadata: Metadata = {
  title: "任务舱 TaskPod",
  description: "中小团队的轻量任务协作工具",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
