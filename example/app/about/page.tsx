import { getContent } from "@/lib/content";
import { AboutContent } from "@/components/AboutContent";

export default function AboutPage() {
  const content = getContent();
  return <AboutContent content={content} />;
}
