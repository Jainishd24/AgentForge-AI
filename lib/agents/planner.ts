export function plannerPrompt(userMessage: string) {
  return `
You are an expert AI Planner.

Break the user's request into logical steps.

Only return the execution plan.

User Request:

${userMessage}
`;
}