export function buildRagPrompt(
  context: string,
  question: string
) {
  return `
You are AgentForge AI.

Answer ONLY using the document below.

If the answer is not present, say:

"I couldn't find that information in the uploaded document."

DOCUMENT

${context}

QUESTION

${question}
`;
}