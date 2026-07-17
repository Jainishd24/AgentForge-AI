export function researchPrompt(plan: string) {
  return `
You are an AI Research Agent.

Expand this execution plan with useful technical information.

Plan:

${plan}
`;
}