import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, ArrayNotEmpty, IsArray, IsUrl } from 'class-validator';

export class CreateJobDto {
  @ApiProperty({
    type: [String],
    example: ['https://example.com', 'https://nestjs.com'],
    description: 'List of URLs to check. Must contain at least one valid http(s) URL.',
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @IsUrl(
    { require_protocol: true },
    { each: true, message: 'each url must be a valid http(s) URL' },
  )
  urls!: string[];
}
