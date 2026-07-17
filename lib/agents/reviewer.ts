export function reviewerPrompt(answer: string) {
  return `
You are an AI Reviewer.

Improve grammar.

Improve formatting.

Correct mistakes.

Return only the improved answer.

${answer}
`;
}