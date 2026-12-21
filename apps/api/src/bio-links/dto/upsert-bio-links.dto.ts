import { IsString, IsOptional, IsNumber, IsBoolean, IsArray, ValidateNested, ArrayMaxSize, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class BioLinkInputDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  id?: string;

  @IsString()
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitle?: string;

  @IsString()
  @MaxLength(2048)
  url!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  iconUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  iconName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  badgeText?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  linkType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  dmChannel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  dmKeyword?: string;

  @IsNumber()
  order!: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  startDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  endDate?: string;

  @IsOptional()
  @IsBoolean()
  showCountdown?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  expirationAction?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  redirectUrl?: string;

  @IsOptional()
  @IsBoolean()
  isGated?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  gateType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  passcode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  gateHint?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;
}

export class UpsertBioLinksDto {
  @IsArray()
  @ArrayMaxSize(25)
  @ValidateNested({ each: true })
  @Type(() => BioLinkInputDto)
  links!: BioLinkInputDto[];
}
