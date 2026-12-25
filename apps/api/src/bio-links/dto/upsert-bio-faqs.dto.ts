import { IsString, IsOptional, IsNumber, IsBoolean, IsArray, ValidateNested, ArrayMaxSize, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class BioFaqInputDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  id?: string;

  @IsString()
  @MaxLength(500)
  question!: string;

  @IsString()
  @MaxLength(750)
  answer!: string;

  @IsNumber()
  order!: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpsertBioFaqsDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitle?: string;

  @IsArray()
  @ArrayMaxSize(25)
  @ValidateNested({ each: true })
  @Type(() => BioFaqInputDto)
  faqs!: BioFaqInputDto[];
}
