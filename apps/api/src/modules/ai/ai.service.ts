import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { OpenAiService } from './openai.service';
import { GenerateWebsiteDto } from './dto/generate-website.dto';
import { AiChatDto } from './dto/ai-chat.dto';

const WEBSITE_SYSTEM_PROMPT = `You are an expert web designer and developer. Generate modern, responsive website components using HTML, CSS, and JavaScript. Return valid JSON with the following structure:
{
  "sections": [
    {
      "id": "unique-id",
      "type": "hero|features|testimonials|pricing|cta|footer|header|content|gallery|stats|team|faq|contact",
      "content": { ... section-specific content ... },
      "styles": { ... CSS styles as object ... }
    }
  ]
}
Make the designs modern, clean, and professional. Use a consistent color scheme and typography.`;

const CHAT_SYSTEM_PROMPT = `You are an AI assistant helping users modify their websites. You can suggest changes to layout, content, styling, and functionality. When the user asks for changes, provide the updated component JSON structure. Be concise and helpful.`;

@Injectable()
export class AiService {
  constructor(
    private prisma: PrismaService,
    private openai: OpenAiService,
  ) {}

  async generateWebsite(userId: string, dto: GenerateWebsiteDto) {
    const sub = await this.prisma.subscription.findUnique({
      where: { userId },
    });

    if (sub && sub.tokenUsage >= sub.tokenLimit) {
      throw new BadRequestException(
        'Token limit reached. Upgrade your plan for more tokens.',
      );
    }

    const promptVersion = '1.0';
    const result = await this.openai.generate({
      prompt: `Create a complete website for: ${dto.prompt}. Style preference: ${dto.style || 'modern'}. Color scheme: ${dto.colorScheme || 'auto'}.`,
      systemPrompt: WEBSITE_SYSTEM_PROMPT,
      temperature: 0.8,
    });

    const generation = await this.prisma.aiGeneration.create({
      data: {
        userId,
        projectId: dto.projectId,
        prompt: dto.prompt,
        response: result.content,
        promptVersion,
        model: result.model,
        tokensUsed: result.totalTokens,
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
        durationMs: result.durationMs,
        status: 'completed',
      },
    });

    if (sub) {
      await this.prisma.subscription.update({
        where: { userId },
        data: { tokenUsage: { increment: result.totalTokens } },
      });
    }

    if (dto.projectId) {
      try {
        const parsed = JSON.parse(result.content);
        const homePage = await this.prisma.page.findFirst({
          where: { projectId: dto.projectId, isHomePage: true },
        });

        if (homePage) {
          await this.prisma.page.update({
            where: { id: homePage.id },
            data: { content: parsed },
          });
        }
      } catch {
        // Response may not be valid JSON; store as-is
      }
    }

    return generation;
  }

  async chat(userId: string, dto: AiChatDto) {
    const sub = await this.prisma.subscription.findUnique({
      where: { userId },
    });

    if (sub && sub.tokenUsage >= sub.tokenLimit) {
      throw new BadRequestException('Token limit reached');
    }

    const result = await this.openai.generate({
      prompt: dto.message,
      systemPrompt: CHAT_SYSTEM_PROMPT,
      temperature: 0.7,
    });

    await this.prisma.aiGeneration.create({
      data: {
        userId,
        projectId: dto.projectId,
        prompt: dto.message,
        response: result.content,
        promptVersion: '1.0',
        model: result.model,
        tokensUsed: result.totalTokens,
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
        durationMs: result.durationMs,
        status: 'completed',
      },
    });

    if (sub) {
      await this.prisma.subscription.update({
        where: { userId },
        data: { tokenUsage: { increment: result.totalTokens } },
      });
    }

    return { message: result.content, tokensUsed: result.totalTokens };
  }

  async getHistory(userId: string, projectId?: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = {
      userId,
      ...(projectId ? { projectId } : {}),
    };

    const [generations, total] = await Promise.all([
      this.prisma.aiGeneration.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          prompt: true,
          response: true,
          model: true,
          tokensUsed: true,
          status: true,
          createdAt: true,
        },
      }),
      this.prisma.aiGeneration.count({ where }),
    ]);

    return {
      data: generations,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getUsageStats(userId: string) {
    const sub = await this.prisma.subscription.findUnique({
      where: { userId },
    });

    const totalGenerations = await this.prisma.aiGeneration.count({
      where: { userId },
    });

    const tokensUsedThisMonth = await this.prisma.aiGeneration.aggregate({
      where: {
        userId,
        createdAt: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      },
      _sum: { tokensUsed: true },
    });

    return {
      totalGenerations,
      tokenUsage: sub?.tokenUsage || 0,
      tokenLimit: sub?.tokenLimit || 0,
      tokensUsedThisMonth: tokensUsedThisMonth._sum.tokensUsed || 0,
      plan: sub?.plan || 'FREE',
    };
  }
}
