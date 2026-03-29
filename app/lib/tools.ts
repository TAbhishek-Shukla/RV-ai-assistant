import { tool } from "@langchain/core/tools";

// Your direct Gemini API call as a LangChain tool
export const geminiDirectTool = tool(
  async (input) => {
    console.log("🛠️ LangChain Tool: Executing direct Gemini API call for:", input.message.substring(0, 50) + "...");

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: input.message }] }],
          generationConfig: {
            maxOutputTokens: 150, // Limit response length
            temperature: 0.7,
          },
        }),
      }
    );

    const text = await res.text();
    console.log("🛠️ LangChain Tool: Received response from Gemini API");

    if (!text || text.trim() === "") {
      return "Empty response from Gemini";
    }

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return "Invalid JSON from Gemini";
    }

    const result = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response";
    console.log("🛠️ LangChain Tool: Processed response:", result.substring(0, 50) + "...");
    return result;
  },
  {
    name: "gemini_chat",
    description: "Direct chat with Gemini AI model (concise responses)",
    schema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          description: "The message to send to Gemini",
        },
      },
      required: ["message"],
    },
  }
);

// Keep the other tools for demonstration
export const summarizeTool = tool(
  (input) => {
    console.log("🛠️ LangChain Tool: Summarizing text");
    const text = input.text;
    // Create a concise summary (max 100 characters)
    const summary = text.length > 200
      ? text.substring(0, 150) + "..."
      : text;
    return `Summary: ${summary}`;
  },
  {
    name: "summarize",
    description: "Create a concise summary of text (max 150 chars)",
    schema: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "The text to summarize",
        },
      },
      required: ["text"],
    },
  }
);

export const codeTool = tool(
  (input) => {
    console.log("🛠️ LangChain Tool: Explaining code");
    const code = input.code;
    // Provide concise code explanation
    const explanation = code.length > 100
      ? "This code performs a programming operation. Key features: " + code.substring(0, 50) + "..."
      : `Code explanation: ${code}`;
    return explanation;
  },
  {
    name: "explain_code",
    description: "Provide concise code explanation (max 100 chars)",
    schema: {
      type: "object",
      properties: {
        code: {
          type: "string",
          description: "The code to explain",
        },
      },
      required: ["code"],
    },
  }
);