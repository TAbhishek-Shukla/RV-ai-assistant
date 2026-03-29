import { runAgent } from "../../lib/agent";

// Simple in-memory rate limiter
const rateLimit = new Map<string, { count: number; resetTime: number }>();
const MAX_CALLS_PER_MINUTE = 10; // Conservative limit for free API
const WINDOW_MS = 60 * 1000; // 1 minute window

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const userLimit = rateLimit.get(ip);

  if (!userLimit || now > userLimit.resetTime) {
    // Reset or create new limit
    rateLimit.set(ip, { count: 1, resetTime: now + WINDOW_MS });
    return true;
  }

  if (userLimit.count >= MAX_CALLS_PER_MINUTE) {
    return false; // Rate limit exceeded
  }

  userLimit.count++;
  return true;
}

export async function POST(req: Request) {
  try {
    // Get client IP for rate limiting (fallback to a default for development)
    const clientIP = req.headers.get('x-forwarded-for') ||
                    req.headers.get('x-real-ip') ||
                    '127.0.0.1';

    if (!checkRateLimit(clientIP)) {
      return Response.json({
        reply: "Rate limit exceeded. Please wait before sending more messages.",
      }, { status: 429 });
    }

    const { message } = await req.json();
    console.log("📨 API: Received chat request:", message.substring(0, 50) + "...");

    // Use LangChain + LangGraph agent (which internally uses your direct Gemini call)
    const reply = await runAgent(message);
    console.log("📤 API: Sending reply:", typeof reply === 'string' ? reply.substring(0, 50) + "..." : "Non-string response");

    return Response.json({
      reply: reply,
    });
  } catch (err) {
    console.error("❌ API: Server error:", err);

    return Response.json({
      reply: "Server error occurred",
    });
  }
}