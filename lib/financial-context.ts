import { dbConnect } from "@/lib/db"
import { Budget } from "@/models/Budget"
import { Goal } from "@/models/Goal"
import { Transaction } from "@/models/Transaction"
import { User } from "@/models/User"
import {
  demoFinancialProfile,
  type FinancialProfile,
  runDecisionEngine,
  type DecisionBundle,
} from "@/utils/decision-engine"
import { endOfMonth, monthKey, startOfMonth } from "@/utils/time"

function parseMonth(month: string) {
  const [y, m] = month.split("-").map(Number)
  const start = new Date(y, m - 1, 1, 0, 0, 0, 0)
  const end = endOfMonth(start)
  return { start, end }
}

/**
 * Build a FinancialProfile from MongoDB when possible; fall back to demo profile
 * so the decision UI always has a rich, demo-ready story.
 */
export async function loadFinancialProfile(userId: string, month = monthKey()): Promise<FinancialProfile> {
  const fallback = demoFinancialProfile(month)

  try {
    await dbConnect()
    const user = await User.findById(userId).lean()
    if (!user) return fallback

    const { start, end } = parseMonth(month)
    const [budget, goals, txns] = await Promise.all([
      Budget.findOne({ userId, month }).lean(),
      Goal.find({ userId }).limit(20).lean(),
      Transaction.find({
        userId,
        occurredAt: { $gte: start, $lte: end },
      })
        .limit(500)
        .lean(),
    ])

    let monthlyIncome = 0
    let monthlyExpenses = 0
    const spendByCategory: Record<string, number> = {}

    for (const t of txns) {
      if (t.type === "income") monthlyIncome += t.amount
      else {
        monthlyExpenses += t.amount
        const cat = t.category || "Other"
        spendByCategory[cat] = (spendByCategory[cat] ?? 0) + t.amount
      }
    }

    // If user has little live data, blend with demo so decision cards still demo well
    const thin = txns.length < 3
    if (thin) {
      return {
        ...fallback,
        month,
        currency: user.currency || "INR",
        cashBalance: user.cashBalance ?? fallback.cashBalance,
        creditLimit: user.creditLimit ?? fallback.creditLimit,
        creditBalance: user.creditBalance ?? fallback.creditBalance,
        goals:
          goals.length > 0
            ? goals.map((g) => ({
                title: g.title,
                targetAmount: g.targetAmount,
                currentAmount: g.currentAmount,
                deadline: g.deadline ? new Date(g.deadline).toISOString() : null,
                status: g.status,
              }))
            : fallback.goals,
      }
    }

    return {
      month,
      currency: user.currency || "INR",
      monthlyIncome: monthlyIncome || fallback.monthlyIncome,
      monthlyExpenses: monthlyExpenses || fallback.monthlyExpenses,
      totalBudget: budget?.totalBudget ?? fallback.totalBudget,
      cashBalance: user.cashBalance ?? fallback.cashBalance,
      investments: fallback.investments,
      creditLimit: user.creditLimit ?? fallback.creditLimit,
      creditBalance: user.creditBalance ?? fallback.creditBalance,
      highInterestDebt: fallback.highInterestDebt,
      savingsYieldPct: fallback.savingsYieldPct,
      debtInterestPct: fallback.debtInterestPct,
      liquidYieldPct: fallback.liquidYieldPct,
      equityIllustrativePct: fallback.equityIllustrativePct,
      emergencyMonthsTarget: fallback.emergencyMonthsTarget,
      goals:
        goals.length > 0
          ? goals.map((g) => ({
              title: g.title,
              targetAmount: g.targetAmount,
              currentAmount: g.currentAmount,
              deadline: g.deadline ? new Date(g.deadline).toISOString() : null,
              status: g.status,
            }))
          : fallback.goals,
      spendByCategory: Object.keys(spendByCategory).length ? spendByCategory : fallback.spendByCategory,
    }
  } catch {
    return fallback
  }
}

export async function getDecisionBundle(userId: string, month = monthKey()): Promise<DecisionBundle> {
  const profile = await loadFinancialProfile(userId, month)
  return runDecisionEngine(profile)
}

export function startOfMonthSafe(d = new Date()) {
  return startOfMonth(d)
}
