import { StateGraph, START, END } from "@langchain/langgraph";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { geminiDirectTool, summarizeTool, codeTool } from "./tools";

const tools = [geminiDirectTool, summarizeTool, codeTool];

// Define the state
interface AgentState {
  messages: (HumanMessage | AIMessage)[];
}

// Define the agent node
async function callAgent(state: AgentState) {
  console.log("🔄 LangGraph: Agent node called - analyzing message content for intent detection");

  const lastMessage = state.messages[state.messages.length - 1];
  if (lastMessage instanceof HumanMessage) {
    const content = lastMessage.content as string;

    // Smart intent detection based on content analysis
    const isCode = /\b(function|class|if|for|while|return|const|let|var|import|export)\b/.test(content) ||
                   content.includes('{') && content.includes('}') ||
                   content.includes('(') && content.includes(')') && content.includes(';');

    const isLongText = content.split(' ').length > 20; // More than 20 words
    const hasCodeKeywords = /\b(code|function|algorithm|script|programming)\b/i.test(content);

    if (isCode || hasCodeKeywords) {
      console.log("🔄 LangGraph: Detected code content - routing to code explanation tool");
      return {
        messages: [new AIMessage({
          content: "",
          tool_calls: [{
            id: "code_explain_call",
            name: "explain_code",
            args: { code: content }
          }]
        })]
      };
    } else if (isLongText) {
      console.log("🔄 LangGraph: Detected long text content - routing to summarization tool");
      return {
        messages: [new AIMessage({
          content: "",
          tool_calls: [{
            id: "summarize_call",
            name: "summarize",
            args: { text: content }
          }]
        })]
      };
    } else {
      // Default to direct Gemini chat for short queries or general conversation
      console.log("🔄 LangGraph: Short query or general chat - routing to Gemini direct tool");
      return {
        messages: [new AIMessage({
          content: "",
          tool_calls: [{
            id: "gemini_call",
            name: "gemini_chat",
            args: { message: content }
          }]
        })]
      };
    }
  }

  return state;
}

// Define the tool node
async function callTool(state: AgentState) {
  console.log("🔧 LangGraph: Tool node called");
  const lastMessage = state.messages[state.messages.length - 1];

  if (lastMessage instanceof AIMessage && lastMessage.tool_calls) {
    const toolCall = lastMessage.tool_calls[0];
    console.log("🛠️ LangChain: Executing tool:", toolCall.name);
    const tool = tools.find(t => t.name === toolCall.name);

    if (tool) {
      const result = await tool.invoke(toolCall.args);
      console.log("✅ Tool execution completed for:", toolCall.name);
      return { messages: [new AIMessage({ content: result })] };
    }
  }

  return state;
}

// Create the graph
const workflow = new StateGraph<AgentState>({
  channels: {
    messages: {
      reducer: (current, update) => current.concat(update),
    },
  },
})
  .addNode("agent", callAgent)
  .addNode("tool", callTool)
  .addEdge(START, "agent")
  .addEdge("agent", "tool")
  .addEdge("tool", END);

export const graph = workflow.compile();

export async function runAgent(input: string) {
  console.log("🚀 LangGraph: Starting agent execution for input:", input.substring(0, 50) + "...");
  const result = await graph.invoke({
    messages: [new HumanMessage(input)],
  });
  console.log("🎯 LangGraph: Agent execution completed");
  return result.messages[result.messages.length - 1].content;
}