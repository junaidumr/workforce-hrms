import { NextResponse } from "next/server";
import { getNotifications, getUnreadNotificationCount } from "@/lib/queries";

export async function GET() {
  const [notifications, unreadCount] = await Promise.all([
    getNotifications(),
    getUnreadNotificationCount(),
  ]);
  return NextResponse.json({ notifications, unreadCount });
}
