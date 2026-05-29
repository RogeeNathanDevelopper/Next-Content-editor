import { getContent } from "@/lib/content";
import { AdminEditView } from "../components/AdminEditView";

export default function AdminEditAbout() {
  const content = getContent();
  return <AdminEditView pageKey="about" content={content} />;
}
