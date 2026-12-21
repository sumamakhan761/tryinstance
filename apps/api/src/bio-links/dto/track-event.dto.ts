import { IsString, IsOptional, IsIn, MaxLength } from 'class-validator';

export class TrackBioEventDto {
  @IsString()
  @MaxLength(100)
  slug!: string;

  @IsString()
  @IsIn(['view', 'click'])
  type!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  linkId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  platform?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  targetUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  referrer?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  deviceType?: string;
}
