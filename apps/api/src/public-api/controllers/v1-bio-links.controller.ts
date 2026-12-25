import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Param,
  Query,
  Body,
  Req,
  UseGuards,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PublicApiKeyGuard } from '../guards/public-api-key.guard';
import { Public } from '../../common/decorators/public.decorator';
import { Throttle } from '@nestjs/throttler';
import { PrismaService } from '../../prisma/prisma.service';
import { BioLinksService } from '../../bio-links/bio-links.service';

@Controller('v1/bio-links')
@Public()
@UseGuards(PublicApiKeyGuard)
@Throttle({ default: { limit: 60, ttl: 60000 } })
export class V1BioLinksController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bioLinksService: BioLinksService,
  ) {}

  private async getBioPageOrThrow(companyId: string) {
    const bioPage = await this.prisma.bioPage.findUnique({
      where: { companyId },
      include: {
        links: { orderBy: { order: 'asc' } },
        products: { orderBy: { order: 'asc' } },
        socialButtons: { orderBy: { order: 'asc' } },
        faqs: { orderBy: { order: 'asc' } },
      },
    });
    if (!bioPage) {
      throw new NotFoundException({
        status: 'error',
        message: 'Bio page not configured for this workspace yet',
        code: 404,
      });
    }
    return bioPage;
  }

  @Get()
  async getBioPage(@Req() req: any) {
    const bioPage = await this.getBioPageOrThrow(req.companyId);
    return {
      status: 'success',
      data: bioPage,
    };
  }

  @Patch()
  async updateBioPage(
    @Req() req: any,
    @Body() body: { displayName?: string; bio?: string; location?: string; isPublished?: boolean },
  ) {
    const bioPage = await this.getBioPageOrThrow(req.companyId);
    const updated = await this.prisma.bioPage.update({
      where: { id: bioPage.id },
      data: {
        ...(body.displayName !== undefined ? { displayName: body.displayName } : {}),
        ...(body.bio !== undefined ? { bio: body.bio } : {}),
        ...(body.location !== undefined ? { location: body.location } : {}),
        ...(body.isPublished !== undefined ? { isPublished: Boolean(body.isPublished) } : {}),
      },
    });
    return {
      status: 'success',
      data: updated,
    };
  }

  @Get('links')
  async listLinks(@Req() req: any) {
    const bioPage = await this.getBioPageOrThrow(req.companyId);
    return {
      status: 'success',
      data: bioPage.links,
    };
  }

  @Post('links')
  async addLink(
    @Req() req: any,
    @Body() body: { title: string; url: string; subtitle?: string; isActive?: boolean },
  ) {
    if (!body?.title || !body?.url) {
      throw new BadRequestException({
        status: 'error',
        message: 'title and url are required',
        code: 400,
      });
    }

    const bioPage = await this.getBioPageOrThrow(req.companyId);
    let isValidUrl = false;
    try {
      const parsedUrl = new URL(body.url);
      isValidUrl =
        parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:';
    } catch {
      isValidUrl = false;
    }
    if (!isValidUrl) {
      throw new BadRequestException({
        status: 'error',
        message: 'url must be a valid http or https URL',
        code: 400,
      });
    }

    const maxOrder = bioPage.links.reduce((max, l) => Math.max(max, l.order), -1);

    const created = await this.prisma.bioLink.create({
      data: {
        bioPageId: bioPage.id,
        title: body.title.trim(),
        url: body.url.trim(),
        subtitle: body.subtitle?.trim() || null,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        order: maxOrder + 1,
      },
    });

    return {
      status: 'success',
      data: created,
    };
  }

  @Delete('links/:linkId')
  async deleteLink(@Req() req: any, @Param('linkId') linkId: string) {
    const bioPage = await this.getBioPageOrThrow(req.companyId);
    const existing = await this.prisma.bioLink.findFirst({
      where: { id: linkId, bioPageId: bioPage.id },
    });
    if (!existing) {
      throw new NotFoundException({
        status: 'error',
        message: 'Bio link not found',
        code: 404,
      });
    }
    await this.prisma.bioLink.delete({ where: { id: linkId } });
    return {
      status: 'success',
      message: 'Bio link deleted',
    };
  }

  @Get('products')
  async listProducts(@Req() req: any) {
    const bioPage = await this.getBioPageOrThrow(req.companyId);
    return {
      status: 'success',
      data: bioPage.products,
    };
  }

  @Get('leads')
  async listLeads(@Req() req: any) {
    const bioPage = await this.getBioPageOrThrow(req.companyId);
    const leads = await this.bioLinksService.getBioPageLeads(req.companyId, bioPage.id);
    return {
      status: 'success',
      data: leads,
    };
  }

  @Get('analytics')
  async getAnalytics(@Req() req: any, @Query('days') daysRaw?: string) {
    const bioPage = await this.getBioPageOrThrow(req.companyId);
    const days = Math.min(365, Math.max(1, Number(daysRaw) || 30));
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [views, clicks, leads] = await Promise.all([
      this.prisma.bioAnalyticsEvent.count({
        where: { bioPageId: bioPage.id, type: 'view', createdAt: { gte: since } },
      }),
      this.prisma.bioAnalyticsEvent.count({
        where: { bioPageId: bioPage.id, type: 'click', createdAt: { gte: since } },
      }),
      this.prisma.bioLead.count({
        where: { bioPageId: bioPage.id, createdAt: { gte: since } },
      }),
    ]);

    return {
      status: 'success',
      data: {
        days,
        page_views: views,
        link_clicks: clicks,
        leads_captured: leads,
      },
    };
  }
}
