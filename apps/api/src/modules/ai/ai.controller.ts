import { Controller, Post, Get, Body, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { GenerateWebsiteDto } from './dto/generate-website.dto';
import { AiChatDto } from './dto/ai-chat.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('AI')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('ai')
export class AiController {
  constructor(private aiService: AiService) {}

  @Post('generate')
  @ApiOperation({ summary: 'Generate website from prompt' })
  async generate(
    @CurrentUser('id') userId: string,
    @Body() dto: GenerateWebsiteDto,
  ) {
    return this.aiService.generateWebsite(userId, dto);
  }

  @Post('chat')
  @ApiOperation({ summary: 'AI chat for website modifications' })
  async chat(@CurrentUser('id') userId: string, @Body() dto: AiChatDto) {
    return this.aiService.chat(userId, dto);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get AI generation history' })
  async getHistory(
    @CurrentUser('id') userId: string,
    @Query('projectId') projectId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.aiService.getHistory(userId, projectId, page, limit);
  }

  @Get('usage')
  @ApiOperation({ summary: 'Get AI usage stats' })
  async getUsageStats(@CurrentUser('id') userId: string) {
    return this.aiService.getUsageStats(userId);
  }
}
