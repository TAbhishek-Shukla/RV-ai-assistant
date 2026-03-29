import { ChatPromptTemplate } from "@langchain/core/prompts";
import { model } from "./llm";

const prompt = ChatPromptTemplate.fromTemplate(
  "Answer clearly and summarized:\n{input}"
);

export const chain = prompt.pipe(model);