export function writerPrompt(research: string) {
  return `
You are a Senior Technical Writer.

Generate a professional answer using this research.

${research}
`;
}