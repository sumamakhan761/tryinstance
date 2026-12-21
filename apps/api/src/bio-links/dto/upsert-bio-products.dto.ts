import { IsString, IsOptional, IsNumber, IsBoolean, IsArray, ValidateNested, ArrayMaxSize, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class BioProductInputDto {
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
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  price?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  originalPrice?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  buttonText?: string;

  @IsString()
  @MaxLength(2048)
  url!: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  badge?: string;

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
  @IsString()
  @MaxLength(100)
  category?: string;
}

export class UpsertBioProductsDto {
  @IsArray()
  @ArrayMaxSize(25)
  @ValidateNested({ each: true })
  @Type(() => BioProductInputDto)
  products!: BioProductInputDto[];
}
