import { NextResponse } from "next/server"
import { z } from "zod"

import { getAuthPayload } from "@/lib/request-auth"

export const runtime = "nodejs"

const CreateTransactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number().positive(),
  category: z.string().default("Other"),
  merchant: z.string().max(80).optional().default(""),
  note: z.string().max(240).optional().default(""),
  occurredAt: z.string().datetime().optional(),
})

export async function GET(req: Request) {
  const auth = getAuthPayload(req)
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // Mock transaction data
  const mockTransactions = [
    {
      id: "1",
      type: "expense" as const,
      amount: 748,
      category: "Food & Dining",
      merchant: "Swiggy",
      note: "Dinner",
      occurredAt: new Date(Date.now() - 86400000 * 2),
      createdAt: new Date(Date.now() - 86400000 * 2),
    },
    {
      id: "2",
      type: "income" as const,
      amount: 75000,
      category: "Salary",
      merchant: "Company",
      note: "Monthly salary",
      occurredAt: new Date(Date.now() - 86400000 * 5),
      createdAt: new Date(Date.now() - 86400000 * 5),
    },
    {
      id: "3",
      type: "expense" as const,
      amount: 3500,
      category: "Shopping",
      merchant: "Amazon",
      note: "Books & gadgets",
      occurredAt: new Date(Date.now() - 86400000 * 10),
      createdAt: new Date(Date.now() - 86400000 * 10),
    },
    {
      id: "4",
      type: "expense" as const,
      amount: 2800,
      category: "Utilities",
      merchant: "BSES",
      note: "Electricity bill",
      occurredAt: new Date(Date.now() - 86400000 * 15),
      createdAt: new Date(Date.now() - 86400000 * 15),
    },
  ]

  return NextResponse.json({
    transactions: mockTransactions,
  })
}

export async function POST(req: Request) {
  const auth = getAuthPayload(req)
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json().catch(() => null)
  const parsed = CreateTransactionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid transaction", issues: parsed.error.flatten() }, { status: 400 })
  }

  // Return mock response (data not persisted)
  const txnId = `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  return NextResponse.json({
    transaction: {
      id: txnId,
      type: parsed.data.type,
      amount: parsed.data.amount,
      category: parsed.data.category,
      merchant: parsed.data.merchant,
      note: parsed.data.note,
      occurredAt: parsed.data.occurredAt ? new Date(parsed.data.occurredAt) : new Date(),
      createdAt: new Date(),
    },
  })
}


