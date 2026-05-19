import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

interface GenerateOptions {
  prompt: string;
  systemPrompt?: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  stream?: boolean;
}

interface GenerateResult {
  content: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  model: string;
  durationMs: number;
}

@Injectable()
export class OpenAiService {
  private readonly logger = new Logger(OpenAiService.name);
  private readonly client: OpenAI;
  private readonly defaultModel: string;
  private readonly maxRetries = 3;

  constructor(private configService: ConfigService) {
    this.client = new OpenAI({
      apiKey: this.configService.get<string>('OPENAI_API_KEY', ''),
    });
    this.defaultModel = this.configService.get<string>(
      'OPENAI_MODEL',
      'gpt-4o',
    );
  }

  async generate(options: GenerateOptions): Promise<GenerateResult> {
    const start = Date.now();
    const model = options.model || this.defaultModel;
    const maxTokens =
      options.maxTokens ||
      this.configService.get<number>('OPENAI_MAX_TOKENS', 4096);

    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const messages: OpenAI.ChatCompletionMessageParam[] = [];

        if (options.systemPrompt) {
          messages.push({ role: 'system', content: options.systemPrompt });
        }

        messages.push({ role: 'user', content: options.prompt });

        const response = await this.client.chat.completions.create({
          model,
          messages,
          max_tokens: maxTokens,
          temperature: options.temperature ?? 0.7,
        });

        const choice = response.choices[0];
        const usage = response.usage;

        return {
          content: choice?.message?.content || '',
          promptTokens: usage?.prompt_tokens || 0,
          completionTokens: usage?.completion_tokens || 0,
          totalTokens: usage?.total_tokens || 0,
          model,
          durationMs: Date.now() - start,
        };
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(
          `OpenAI attempt ${attempt}/${this.maxRetries} failed: ${lastError.message}`,
        );

        if (attempt < this.maxRetries) {
          await new Promise((resolve) =>
            setTimeout(resolve, 1000 * attempt),
          );
        }
      }
    }

    throw lastError || new Error('OpenAI generation failed');
  }

  async *generateStream(
    options: GenerateOptions,
  ): AsyncGenerator<string, void, unknown> {
    const model = options.model || this.defaultModel;
    const maxTokens =
      options.maxTokens ||
      this.configService.get<number>('OPENAI_MAX_TOKENS', 4096);

    const messages: OpenAI.ChatCompletionMessageParam[] = [];

    if (options.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt });
    }

    messages.push({ role: 'user', content: options.prompt });

    const stream = await this.client.chat.completions.create({
      model,
      messages,
      max_tokens: maxTokens,
      temperature: options.temperature ?? 0.7,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        yield content;
      }
    }
  }
}
