import OpenAI from "openai";

const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY;

const openai = apiKey
  ? new OpenAI({
      baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      apiKey,
    })
  : null;

const systemPrompt = `You are RECAP AI, a helpful assistant for the RECAP EMS Clinical Lab Tracking System. You help students, instructors, and administrators with questions about:

- EMS education and certification requirements (EMR, EMT, AEMT, Paramedic)
- Clinical shift requirements and documentation
- Lab skills and assessments
- Patient Care Reports (PCRs)
- Progress tracking and completion requirements
- Program policies and procedures

Key information about RECAP:
- Students complete clinical shifts where they interact with real patients
- Lab sessions test and evaluate student skills
- Each certification level (EMR, EMT, AEMT, Paramedic) has specific requirements
- PCRs must be completed within specified time limits
- Preceptor evaluations are integrated into the shift workflow

Be helpful, concise, and accurate. If you don't know something specific about the user's program, encourage them to check with their instructor or program administrator.`;

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export async function getChatCompletion(
  messages: ChatMessage[],
  userContext?: {
    role?: string;
    certificationLevel?: string;
    cohortName?: string;
  }
): Promise<string> {
  if (!openai) {
    throw new Error("AI Assistant is not configured. Set OPENAI_API_KEY to enable it.");
  }

  try {
    let contextualSystemPrompt = systemPrompt;
    
    if (userContext) {
      contextualSystemPrompt += `\n\nUser Context:`;
      if (userContext.role) {
        contextualSystemPrompt += `\n- User Role: ${userContext.role}`;
      }
      if (userContext.certificationLevel) {
        contextualSystemPrompt += `\n- Certification Level: ${userContext.certificationLevel}`;
      }
      if (userContext.cohortName) {
        contextualSystemPrompt += `\n- Cohort: ${userContext.cohortName}`;
      }
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: contextualSystemPrompt },
        ...messages.map((msg) => ({
          role: msg.role as "user" | "assistant",
          content: msg.content,
        })),
      ],
      max_tokens: 1000,
      temperature: 0.7,
    });

    return response.choices[0]?.message?.content || "I apologize, but I couldn't generate a response. Please try again.";
  } catch (error) {
    console.error("AI Assistant error:", error);
    throw new Error("Failed to get AI response");
  }
}
