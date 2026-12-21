import { IsString, IsOptional, IsNumber, IsBoolean, IsArray, ValidateNested, ArrayMaxSize, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class SocialButtonInputDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  id?: string;

  @IsString()
  @MaxLength(50)
  platform!: string;

  @IsString()
  @MaxLength(2048)
  value!: string;

  @IsNumber()
  order!: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpsertSocialButtonsDto {
  @IsArray()
  @ArrayMaxSize(25)
  @ValidateNested({ each: true })
  @Type(() => SocialButtonInputDto)
  buttons!: SocialButtonInputDto[];
}
