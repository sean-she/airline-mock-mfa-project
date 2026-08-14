import { Button } from "@/components/ui/button";

/**
 * The tinted gold chip used for every secondary call to action
 * ("View seat map →", "Open details →", the lookup result codes).
 *
 * A named wrapper over `<Button variant="goldChip" size="chip">` — the styling
 * lives in `buttonVariants`; this just keeps the design's name for the pattern.
 */
export function GoldCta(props: React.ComponentProps<typeof Button>) {
  return <Button type="button" variant="goldChip" size="chip" {...props} />;
}
