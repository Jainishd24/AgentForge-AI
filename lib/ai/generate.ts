import { openrouter } from "./openrouter";

export async function generate(prompt: string) {
  console.log("Generating...");

  const completion = await openrouter.chat.completions.create({
    model: process.env.OPENROUTER_MODEL!,
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  console.log("Completed");

  return completion.choices[0].message.content ?? "";
}