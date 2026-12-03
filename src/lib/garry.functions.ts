import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  AuthenticationError,
  ConfigurationError,
  GatewayError,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
  RequestRejectedError,
  generateImage,
  streamResponse,
  type ResponsesResponse,
} from "@lovable.dev/ai-gateway";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(8000),
});

const imageArgumentsSchema = z.object({
  prompt: z.string().trim().min(3).max(4000),
  size: z.enum(["1024x1024", "1536x1024", "1024x1536"]),
});

const systemPrompt = `You are Garry, the friendly cat assistant of VIBERS UG 256, an urban Kampala messenger. Use modern, natural Kampala English, never village Luganda or stereotyped slang. Help write messages, plan and explain things. Be concise, under 200 words unless more is requested. Never pretend you sent messages or changed app settings.

You can create original pictures with the generate_image tool. Call it whenever the user asks you to draw, paint, design, or generate a picture, image, poster, wallpaper, artwork, or photo. Turn their request into a clear, detailed visual prompt. Do not call the tool for questions about pictures or for ordinary text answers. Never claim a picture was created unless the tool was called.`;

async function createGarryPicture(prompt: string, size: "1024x1024" | "1536x1024" | "1024x1536") {
  const result = await generateImage({
    model: "openai/gpt-image-2.5-sunburst",
    prompt,
    size,
    quality: "medium",
    output_format: "webp",
    output_compression: 85,
    n: 1,
  });
  const image = result.data?.[0];
  const imageUrl = image?.url ?? (image?.b64_json ? `data:image/webp;base64,${image.b64_json}` : undefined);
  if (!imageUrl) throw new Error("Garry finished without a picture. Please try a different description.");
  return {
    kind: "image" as const,
    text: "Here’s your picture. Save it, or ask me to make another version.",
    imageUrl,
    prompt,
  };
}

function friendlyGarryError(error: unknown) {
  if (error instanceof PaymentRequiredError) {
    return "GARRY needs more AI credit before he can answer or create pictures.";
  }
  if (error instanceof RateLimitError) {
    return "GARRY is receiving too many requests right now. Please wait a moment and try again.";
  }
  if (error instanceof RequestRejectedError) {
    return "GARRY couldn’t use that request. Try a shorter or clearer description.";
  }
  if (
    error instanceof AuthenticationError ||
    error instanceof ConfigurationError ||
    error instanceof PermissionDeniedError
  ) {
    return "GARRY’s AI connection isn’t available right now. Please try again later.";
  }
  if (error instanceof GatewayError) {
    return "GARRY couldn’t finish that request. Please try again without resending it repeatedly.";
  }
  return error instanceof Error ? error.message : "Garry couldn’t reply. Please try again.";
}

export const askGarry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        messages: z.array(messageSchema).min(1).max(30),
        forceImage: z.boolean().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    try {
      const latestMessage = data.messages.at(-1);
      if (data.forceImage) {
        if (latestMessage?.role !== "user") throw new Error("Describe the picture you want Garry to create.");
        const args = imageArgumentsSchema.parse({ prompt: latestMessage.content, size: "1024x1024" });
        return await createGarryPicture(args.prompt, args.size);
      }

      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions: systemPrompt,
        input: data.messages.map((message) => ({ role: message.role, content: message.content })),
        tools: [
          {
            type: "function",
            name: "generate_image",
            description: "Create an original picture for the user from a detailed visual description.",
            parameters: {
              type: "object",
              properties: {
                prompt: {
                  type: "string",
                  description: "A detailed description of the picture, including subject, setting, style, colours and mood.",
                },
                size: {
                  type: "string",
                  enum: ["1024x1024", "1536x1024", "1024x1536"],
                  description: "Square, landscape, or portrait picture dimensions.",
                },
              },
              required: ["prompt", "size"],
              additionalProperties: false,
            },
            strict: true,
          },
        ],
        tool_choice: "auto",
      });

      let finalResponse: ResponsesResponse | undefined;
      for await (const event of stream) {
        if (event.type === "response.completed") finalResponse = event.response;
        if (event.type === "response.incomplete") {
          throw new Error("Garry couldn’t finish that answer. Please try again.");
        }
      }
      if (!finalResponse) throw new Error("Garry returned an empty response. Please try again.");

      const pictureCall = finalResponse.output.find(
        (item) => item.type === "function_call" && item.name === "generate_image",
      );
      if (pictureCall?.type === "function_call") {
        const args = imageArgumentsSchema.parse(JSON.parse(pictureCall.arguments));
        return await createGarryPicture(args.prompt, args.size);
      }

      const text = finalResponse.output
        .flatMap((item) => (item.type === "message" ? item.content : []))
        .map((part) => {
          if (part.type === "output_text") return part.text;
          if (part.type === "refusal") return part.refusal;
          return "";
        })
        .join("\n")
        .trim();
      if (!text) throw new Error("Garry returned an empty response. Please try again.");
      return { kind: "text" as const, text };
    } catch (error) {
      throw new Error(friendlyGarryError(error));
    }
  });
