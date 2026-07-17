import { generate } from "../ai/generate";

import { plannerPrompt } from "./planner";
import { researchPrompt } from "./research";
import { writerPrompt } from "./writer";
import { reviewerPrompt } from "./reviewer";

export async function runAgentWorkflow(userPrompt: string) {
  console.log("Planner Started");

  const plan = await generate(plannerPrompt(userPrompt));

  console.log("Planner Finished");

  console.log("Research Started");

  const research = await generate(researchPrompt(plan));

  console.log("Research Finished");

  console.log("Writer Started");

  const draft = await generate(writerPrompt(research));

  console.log("Writer Finished");

  console.log("Reviewer Started");

  const finalAnswer = await generate(reviewerPrompt(draft));

  console.log("Reviewer Finished");

  return finalAnswer;
}