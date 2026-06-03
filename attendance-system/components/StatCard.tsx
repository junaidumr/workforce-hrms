import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: string;
  trend: string;
  trendUp?: boolean;
  icon: LucideIcon;
  variant?: "default" | "success" | "destructive" | "warning";
};

const variantStyles = {
  default: "text-foreground",
  success: "text-chart-1",
  destructive: "text-destructive",
  warning: "text-chart-4",
};

export function StatCard({
  label,
  value,
  trend,
  trendUp,
  icon: Icon,
  variant = "default",
}: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </CardTitle>
        <div className="rounded-lg bg-muted p-2 text-muted-foreground">
          <Icon className="size-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className={cn("text-3xl font-bold tracking-tight", variantStyles[variant])}>
          {value}
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          {trendUp !== undefined && (
            trendUp ? (
              <TrendingUp className="size-3.5 text-chart-1" />
            ) : (
              <TrendingDown className="size-3.5 text-destructive" />
            )
          )}
          <Badge variant="secondary" className="font-normal">
            {trend}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
