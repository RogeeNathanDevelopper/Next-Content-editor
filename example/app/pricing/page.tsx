import { getContent } from "@/lib/content";
import { PricingContent } from "@/components/PricingContent";

export default function PricingPage() {
  const content = getContent();
  return <PricingContent content={content} />;
}
