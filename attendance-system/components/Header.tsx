"use client";

import { useEffect, useState } from "react";
import { CircleHelp, Search } from "lucide-react";
import { NotificationBell } from "@/components/NotificationBell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

type HeaderProps = {
  searchPlaceholder?: string;
  title?: string;
  description?: string;
  userAvatar?: string;
  userName?: string;
};

type Notification = {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
};

export function Header({
  searchPlaceholder = "Search resources...",
  title,
  description,
  userAvatar = "",
  userName = "U",
}: HeaderProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((data) => {
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      })
      .catch(() => {});
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">
          {(title || description) && (
            <div className="hidden min-w-0 shrink-0 sm:block">
              {title && (
                <h2 className="truncate text-lg font-semibold tracking-tight">{title}</h2>
              )}
              {description && (
                <p className="truncate text-sm text-muted-foreground">{description}</p>
              )}
            </div>
          )}
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder={searchPlaceholder}
              className="h-9 bg-muted/40 pl-9"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <NotificationBell
            notifications={notifications.map((n) => ({
              ...n,
              createdAt: new Date(n.createdAt),
            }))}
            unreadCount={unreadCount}
          />
          <Button variant="ghost" size="icon-sm" className="hidden sm:inline-flex">
            <CircleHelp className="size-4" />
          </Button>
          <Separator orientation="vertical" className="mx-1 hidden h-6 sm:block" />
          <Avatar className="size-8">
            {userAvatar ? <AvatarImage src={userAvatar} alt="User profile" /> : null}
            <AvatarFallback>{userName[0]}</AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}
