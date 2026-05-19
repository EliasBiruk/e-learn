import { IsString, MaxLength, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GenerateWebsiteDto {
  @ApiProperty({ example: 'A modern SaaS landing page for a project management tool' })
  @IsString()
  @MaxLength(2000)
  prompt!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  projectId?: string;

  @ApiPropertyOptional({ example: 'modern' })
  @IsOptional()
  @IsString()
  style?: string;

  @ApiPropertyOptional({ example: 'blue and white' })
  @IsOptional()
  @IsString()
  colorScheme?: string;
}
