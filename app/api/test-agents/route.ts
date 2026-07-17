import { NextRequest, NextResponse } from "next/server";
import { runAgentWorkflow } from "@/lib/agents/orchestrator";

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();

    const result = await runAgentWorkflow(message);

    return NextResponse.json({
      result,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: "Agent workflow failed",
      },
      {
        status: 500,
      }
    );
  }
}