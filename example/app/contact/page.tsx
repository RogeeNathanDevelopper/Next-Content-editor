import { getContent } from "@/lib/content";
import { ContactContent } from "@/components/ContactContent";

export default function ContactPage() {
  const content = getContent();
  return <ContactContent content={content} />;
}
