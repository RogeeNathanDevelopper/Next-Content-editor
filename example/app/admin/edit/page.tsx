import { getContent } from "@/lib/content";
import { AdminEditView } from "./components/AdminEditView";

export default function AdminEditHome() {
  const content = getContent();
  return <AdminEditView pageKey="home" content={content} />;
}
