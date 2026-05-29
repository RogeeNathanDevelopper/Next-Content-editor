import type { Metadata } from "next";

// Prevent all search engines from indexing any /admin/* route.
// This covers /admin (login) and /admin/edit (editing view).
export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
