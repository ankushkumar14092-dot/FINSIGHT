import { NextResponse } from "next/server"

import { getDecisionBundle } from "@/lib/financial-context"
import { getAuthPayload } from "@/lib/request-auth"
import { monthKey } from "@/utils/time"

export const runtime = "nodejs"

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

export async function GET(req: Request) {
  const auth = getAuthPayload(req)
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const url = new URL(req.url)
  const month = url.searchParams.get("month") ?? monthKey()

  const bundle = await getDecisionBundle(auth.sub, month)
  const p = bundle.profile

  const creditUtil = p.creditLimit > 0 ? p.creditBalance / p.creditLimit : 0
  const overspendRatio = p.totalBudget > 0 ? (p.monthlyExpenses - p.totalBudget) / p.totalBudget : 0
  const riskScore = clamp(Math.round(creditUtil * 55 + Math.max(0, overspendRatio) * 35 + 10), 0, 100)

  const expenseBreakdown = Object.entries(p.spendByCategory).map(([category, amount]) => ({
    category,
    amount,
  }))

  const incomeVsExpenses = Array.from({ length: 15 }).map((_, i) => ({
    day: new Date(Date.now() - (14 - i) * 86400000).toISOString().split("T")[0],
    income: i % 3 === 0 ? Math.round(p.monthlyIncome / 3) : 0,
    expense: Math.round(p.monthlyExpenses / 15 + (i % 4) * 400),
  }))

  const investmentGrowth = [
    { month: "2025-09", value: Math.round(p.investments * 0.8) },
    { month: "2025-10", value: Math.round(p.investments * 0.84) },
    { month: "2025-11", value: Math.round(p.investments * 0.88) },
    { month: "2025-12", value: Math.round(p.investments * 0.92) },
    { month: "2026-01", value: Math.round(p.investments * 0.96) },
    { month: "2026-02", value: p.investments },
  ]

  const portfolioValue = p.investments
  const portfolioBreakdown = {
    equity: Math.round(portfolioValue * 0.4),
    mutualFunds: Math.round(portfolioValue * 0.28),
    crypto: Math.round(portfolioValue * 0.2),
    bonds: Math.round(portfolioValue * 0.1),
    other: Math.round(portfolioValue * 0.02),
  }

  const totalAssets = p.cashBalance + p.investments
  const netWorth = totalAssets - p.creditBalance - p.highInterestDebt

  const upiRecent = [
    { id: "1", type: "sent" as const, amount: 8500, from: "Amazon Pay", note: "Shopping", date: "Recent" },
    { id: "2", type: "received" as const, amount: p.monthlyIncome, from: "Salary", note: "Monthly salary", date: "Recent" },
    { id: "3", type: "sent" as const, amount: 4200, from: "Swiggy", note: "Food delivery", date: "Recent" },
  ]

  return NextResponse.json({
    month,
    kpis: {
      healthScore: bundle.health.score,
      totalBalance: netWorth,
      monthlyIncome: Math.round(p.monthlyIncome),
      monthlyExpenses: Math.round(p.monthlyExpenses),
    },
    risk: {
      riskScore,
      creditUtilization: Math.round(creditUtil * 100),
    },
    charts: {
      expenseBreakdown,
      incomeVsExpenses,
      investmentGrowth,
    },
    budget: {
      totalBudget: p.totalBudget,
      remaining: Math.round(p.totalBudget - p.monthlyExpenses),
    },
    assets: {
      totalAssets,
      cashBalance: p.cashBalance,
      investments: portfolioValue,
      creditLimit: p.creditLimit,
      creditBalance: p.creditBalance,
      netWorth,
    },
    portfolio: portfolioBreakdown,
    upi: {
      received: p.monthlyIncome,
      sent: Math.round(p.monthlyExpenses * 0.25),
      recent: upiRecent,
    },
    health: bundle.health,
    disclaimer: bundle.disclaimer,
  })
}
