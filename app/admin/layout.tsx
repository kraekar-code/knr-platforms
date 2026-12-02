import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Back office — KNR Platforms",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div lang="fr" className="min-h-dvh">
      {children}
    </div>
  );
}
