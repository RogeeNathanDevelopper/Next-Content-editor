import { getContent } from "@/lib/content";
import { AdminEditView } from "../components/AdminEditView";

export default function AdminEditContact() {
  const content = getContent();
  return <AdminEditView pageKey="contact" content={content} />;
}
