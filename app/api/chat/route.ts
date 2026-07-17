import { NextRequest } from "next/server";
import { openrouter } from "@/lib/ai/openrouter";
import { retrieveRelevantContext } from "@/lib/document/retriever";

export async function POST(req: NextRequest) {
  try {
    const { message, document } = await req.json();

   let prompt = message;

if (document?.uploaded && document.chunks?.length) {
  const context = retrieveRelevantContext(
    document.chunks,
    message
  );
  console.log(context.length);
console.log("========== CONTEXT START ==========");
console.log(context);
console.log("========== CONTEXT END ==========");

  prompt = `
You are AgentForge AI.

Answer the user's question ONLY using the retrieved context below.

If the answer cannot be found in the context,
reply:

"I couldn't find that information in the uploaded document."

------------- CONTEXT -------------

${context}

------------- QUESTION -------------

${message}
`;
}

    const stream = await openrouter.chat.completions.create({
      model: process.env.OPENROUTER_MODEL!,
      stream: true,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const encoder = new TextEncoder();

    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices?.[0]?.delta?.content;

            if (content) {
              controller.enqueue(encoder.encode(content));
            }
          }

          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error(error);

    return new Response("Failed to generate response", {
      status: 500,
    });
  }
}