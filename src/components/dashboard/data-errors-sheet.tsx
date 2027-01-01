import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { DataErrorSection } from "@/lib/data-errors";
import { SectionHeading } from "./detail-sheet-helpers";

interface DataErrorsSheetProps {
  sections: DataErrorSection[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Field the normalizer records when the row itself is malformed. */
const WHOLE_ROW_FIELD = "_row";

export function DataErrorsSheet({
  sections,
  open,
  onOpenChange,
}: DataErrorsSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="motion-safe:data-[state=open]:animate-in sm:max-w-md"
      >
        <SheetHeader className="pr-8">
          <SheetTitle>Data that couldn't be read</SheetTitle>
          <SheetDescription>
            Check these items in VBR, then re-export with the latest
            veeam-healthcheck.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1 px-4 pb-4">
          <div className="space-y-5">
            {sections.map(({ section, label, groups }) => (
              <section key={section} aria-label={label} className="space-y-2">
                <SectionHeading>{label}</SectionHeading>
                {groups.map(({ kind, field, reason, items }) => (
                  <div
                    key={`${kind}:${field}:${reason}`}
                    className="space-y-1.5 rounded-md border p-3 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      {field !== WHOLE_ROW_FIELD && (
                        <span className="font-mono break-all">{field}</span>
                      )}
                      <Badge variant="outline" className="ml-auto">
                        {kind === "dropped-row" ? "Left out" : "Value ignored"}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground">{reason}</p>
                    <ul className="list-inside list-disc space-y-0.5">
                      {items.map((item) => (
                        <li key={item.rowIndex} className="break-words">
                          {item.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            ))}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
