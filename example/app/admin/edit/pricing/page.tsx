import { getContent } from "@/lib/content";
import { AdminEditView } from "../components/AdminEditView";

export default function AdminEditPricing() {
  const content = getContent();
  return <AdminEditView pageKey="pricing" content={content} />;
}
