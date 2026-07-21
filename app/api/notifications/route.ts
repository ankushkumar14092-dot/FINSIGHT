import { NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/request-auth"
import { monthKey } from "@/utils/time"

export const runtime = "nodejs"

export async function GET(req: Request) {
  const auth = getAuthPayload(req)
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const url = new URL(req.url)
  const month = url.searchParams.get("month") ?? monthKey()

  // Mock notifications
  const mockNotifications = [
    {
      id: "1",
      type: "budget_alert" as const,
      title: "Budget Alert",
      message: "You've spent $1,680 out of your $2,000 budget for February",
      read: false,
      createdAt: new Date(Date.now() - 86400000),
    },
    {
      id: "2",
      type: "milestone" as const,
      title: "Savings Milestone",
      message: "Great job! You've saved $1,800 this month",
      read: false,
      createdAt: new Date(Date.now() - 86400000 * 2),
    },
    {
      id: "3",
      type: "investment" as const,
      title: "Portfolio Update",
      message: "Your investment portfolio grew by 2.3% this month",
      read: true,
      createdAt: new Date(Date.now() - 86400000 * 5),
    },
    {
      id: "4",
      type: "expense_spike" as const,
      title: "Expense Alert",
      message: "Your food spending increased by 15% compared to last month",
      read: true,
      createdAt: new Date(Date.now() - 86400000 * 7),
    },
  ]

  return NextResponse.json({
    notifications: mockNotifications,
  })
}


