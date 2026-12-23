import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import * as dns from 'node:dns';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';
import { InviteUserDto } from './dto/invite-user.dto';
import { AcceptInviteDto } from './dto/accept-invite.dto';
import { SyncUserDto } from './dto/sync-user.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly prisma: PrismaService) { }

  async syncUser(dto: SyncUserDto) {
    const email = dto.email.toLowerCase().trim();
    let user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        company: true,
        ownedCompanies: true,
      },
    });

    if (!user) {
      const userCount = await this.prisma.user.count();
      const isFirstUser = userCount === 0;

      // Check if there is an active pending invitation for this email
      const pendingInvite = await this.prisma.invitation.findFirst({
        where: {
          email,
          acceptedAt: null,
          expiresAt: { gt: new Date() },
        },
      });

      const initialRole = pendingInvite
        ? pendingInvite.role
        : isFirstUser
          ? 'OWNER'
          : 'VIEWER';
      const initialCompanyId = pendingInvite ? pendingInvite.companyId : null;

      user = await this.prisma.user.create({
        data: {
          email,
          name: dto.name || null,
          image: dto.image || null,
          role: initialRole as any,
          companyId: initialCompanyId,
          emailVerified: new Date(),
        },
        include: {
          company: true,
          ownedCompanies: true,
        },
      });

      if (pendingInvite) {
        await this.prisma.invitation.update({
          where: { id: pendingInvite.id },
          data: { acceptedAt: new Date() },
        });
      }

      this.logger.log(`Created new synced user: ${user.email} (role: ${user.role})`);
    } else {
      // Update name/image if missing or changed
      const updates: any = {};
      if (!user.name && dto.name) updates.name = dto.name;
      if (!user.image && dto.image) updates.image = dto.image;

      if (Object.keys(updates).length > 0) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: updates,
          include: {
            company: true,
            ownedCompanies: true,
          },
        });
      }
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      image: user.image,
      companyId: user.companyId,
      company: user.company,
      ownedCompanies: user.ownedCompanies || [],
    };
  }

  async checkEmail(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
    return { exists: !!user };
  }

  async inviteUser(currentUser: any, dto: InviteUserDto) {
    if (!currentUser?.companyId) {
      throw new BadRequestException('User does not belong to any active company');
    }

    if (!currentUser?.role || !['OWNER', 'ADMIN'].includes(currentUser.role)) {
      throw new ForbiddenException('Only owners and admins can invite team members');
    }

    const email = dto.email.toLowerCase().trim();
    const role = dto.role || 'VIEWER';

    if ((role as string) === 'OWNER') {
      throw new ForbiddenException('Cannot invite users as owner');
    }

    // Check if user already exists in this company
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser && existingUser.companyId === currentUser.companyId) {
      throw new BadRequestException('User is already a member of this company');
    }

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const invitation = await this.prisma.invitation.create({
      data: {
        email,
        role: role as any,
        companyId: currentUser.companyId,
        token,
        invitedBy: currentUser.id,
        expiresAt,
      },
    });

    this.logger.log(`Created invitation for ${email} to company ${currentUser.companyId}`);
    return {
      success: true,
      token: invitation.token,
      expiresAt: invitation.expiresAt,
    };
  }

  async getInvite(token: string) {
    if (!token) {
      throw new BadRequestException('Invitation token is required');
    }

    const invitation = await this.prisma.invitation.findUnique({
      where: { token },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            companyId: true,
          },
        },
      },
    });

    if (!invitation) {
      throw new NotFoundException('Invalid or unknown invitation token');
    }

    if (invitation.acceptedAt) {
      throw new BadRequestException('Invitation has already been accepted');
    }

    return {
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
      company: {
        id: invitation.company.id,
        name: invitation.company.name,
        companyId: invitation.company.companyId,
      },
    };
  }

  async acceptInvite(currentUser: any, dto: AcceptInviteDto) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token: dto.token },
      include: { company: true },
    });

    if (!invitation) {
      throw new NotFoundException('Invalid or unknown invitation token');
    }

    if (invitation.acceptedAt) {
      throw new BadRequestException('Invitation has already been accepted');
    }

    if (new Date(invitation.expiresAt) < new Date()) {
      throw new BadRequestException('Invitation has expired');
    }

    if (currentUser.email.toLowerCase() !== invitation.email.toLowerCase()) {
      throw new ForbiddenException('Logged in email does not match invitation recipient');
    }

    // Associate user with company and role
    const updatedUser = await this.prisma.user.update({
      where: { id: currentUser.id },
      data: {
        companyId: invitation.companyId,
        role: invitation.role,
      },
      include: {
        company: true,
      },
    });

    // Mark invitation accepted
    await this.prisma.invitation.update({
      where: { id: invitation.id },
      data: { acceptedAt: new Date() },
    });

    this.logger.log(`User ${currentUser.email} accepted invitation and joined ${invitation.companyId}`);
    return {
      success: true,
      user: updatedUser,
      company: updatedUser.company,
    };
  }

  async getMe(currentUser: any) {
    if (!currentUser) return null;
    return {
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      role: currentUser.role,
      image: currentUser.image,
      companyId: currentUser.companyId,
      company: currentUser.company,
      ownedCompanies: currentUser.ownedCompanies || [],
    };
  }

  async adapterCreateUser(data: any) {
    const email = data.email.toLowerCase().trim();
    const totalUsers = await this.prisma.user.count();
    const isFirstUser = totalUsers === 0;

    return this.prisma.user.create({
      data: {
        email,
        name: data.name || null,
        image: data.image || null,
        emailVerified: data.emailVerified ? new Date(data.emailVerified) : null,
        role: isFirstUser ? 'OWNER' : 'VIEWER',
      },
    });
  }

  async adapterGetUser(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async adapterGetUserByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
  }

  async adapterGetUserByAccount(provider: string, providerAccountId: string) {
    const account = await this.prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider,
          providerAccountId,
        },
      },
      include: { user: true },
    });
    return account?.user || null;
  }

  async adapterUpdateUser(data: any) {
    const { id, ...rest } = data;
    if (rest.email) rest.email = rest.email.toLowerCase().trim();
    if (rest.emailVerified) rest.emailVerified = new Date(rest.emailVerified);
    return this.prisma.user.update({
      where: { id },
      data: rest,
    });
  }

  async adapterLinkAccount(data: any) {
    return this.prisma.account.create({
      data: {
        userId: data.userId,
        type: data.type,
        provider: data.provider,
        providerAccountId: data.providerAccountId,
        refresh_token: data.refresh_token,
        access_token: data.access_token,
        expires_at: data.expires_at,
        token_type: data.token_type,
        scope: data.scope,
        id_token: data.id_token,
        session_state: data.session_state,
      },
    });
  }

  async adapterCreateVerificationToken(data: any) {
    return this.prisma.verificationToken.create({
      data: {
        identifier: data.identifier,
        token: data.token,
        expires: new Date(data.expires),
      },
    });
  }

  async adapterUseVerificationToken(identifier: string, token: string) {
    try {
      return await this.prisma.verificationToken.delete({
        where: {
          identifier_token: {
            identifier,
            token,
          },
        },
      });
    } catch {
      return null;
    }
  }

  async sendVerificationEmail(to: string, url: string) {
    try {
      const rawHost = process.env.EMAIL_SERVER_HOST || 'smtp.gmail.com';
      let host = rawHost;
      try {
        const lookup = await dns.promises.lookup(rawHost, { family: 4 });
        if (lookup?.address) {
          host = lookup.address;
        }
      } catch (dnsErr) {
        this.logger.warn(`Could not force IPv4 lookup for ${rawHost}:`, dnsErr);
      }

      const isSecure = process.env.EMAIL_SERVER_PORT === '465';
      const transporter = nodemailer.createTransport({
        host,
        port: parseInt(process.env.EMAIL_SERVER_PORT || '465', 10),
        secure: isSecure,
        auth: {
          user: process.env.EMAIL_SERVER_USER,
          pass: process.env.EMAIL_SERVER_PASSWORD,
        },
        tls: {
          servername: rawHost,
        },
      });

      const from =
        process.env.EMAIL_FROM ||
        process.env.EMAIL_SERVER_USER ||
        'noreply@tryinstance.vercel.app';

      await transporter.sendMail({
        from,
        to,
        subject: 'Sign in to Instance',
        html: `<p>Click here to sign in: <a href="${url}">${url}</a></p>`,
      });
      return { success: true };
    } catch (err: any) {
      this.logger.error('Failed to send verification email', err);
      if (process.env.NODE_ENV === 'development') {
        this.logger.warn(`Fallback Sign-In Link for ${to}: ${url}`);
      }
      return { success: false, error: err.message };
    }
  }
}
