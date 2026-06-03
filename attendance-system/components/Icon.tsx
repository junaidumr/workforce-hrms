import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Search,
  Timer,
} from "lucide-react";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  arrow_forward: ArrowRight,
  arrow_back: ArrowLeft,
  chevron_left: ChevronLeft,
  chevron_right: ChevronRight,
  timer: Timer,
  schedule: Clock,
  event_busy: Calendar,
  receipt_long: FileText,
};

export function Icon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const LucideIcon = icons[name] ?? Search;
  return <LucideIcon className={cn("size-4", className)} />;
}
