// Transparent layout — AdminEditView in each page owns its own EditableRoot.
export default function AdminEditLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
