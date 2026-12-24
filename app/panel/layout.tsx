import { Suspense } from "react";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return <Suspense>{children}</Suspense>;
}
