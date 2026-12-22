import { Module } from "@nestjs/common";

import { ScheduleModule } from "@nestjs/schedule";
import { AuthModule } from "./auth/auth.module";

import { APP_GUARD } from "@nestjs/core";
import {
  ThrottlerGuard,
  ThrottlerModule,
  ThrottlerModuleOptions,
} from "@nestjs/throttler";
import { AppCacheModule } from "./cache/cache.module";
import { AppController } from "./app.controller";
import { ClamScanModule } from "./clamscan/clamscan.module";
import { ConfigModule } from "./config/config.module";
import { EmailModule } from "./email/email.module";
import { FileModule } from "./file/file.module";
import { JobsModule } from "./jobs/jobs.module";
import { OAuthModule } from "./oauth/oauth.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ReverseShareModule } from "./reverseShare/reverseShare.module";
import { ShareController } from "./share/share.controller";
import { ShareModule } from "./share/share.module";
import { UserModule } from "./user/user.module";

export const throttlerOptions: ThrottlerModuleOptions = {
  errorMessage: "Too many attempts. Please try again in a few minutes.",
  // Opening a share and entering its password use the same route. Only passwords
  // are counted, so that a link opened by a whole office doesn't block itself.
  skipIf: (context) =>
    context.getHandler() === ShareController.prototype.getShareToken &&
    !context.switchToHttp().getRequest().body?.password,
  // Too loose to ever trigger (the TTL is in milliseconds), and it has to be:
  // pages are rendered on the server, so requests from all visitors reach the
  // backend from the same address. The limits that matter are on the routes.
  throttlers: [{ ttl: 60, limit: 100 }],
};

@Module({
  imports: [
    ConfigModule,
    AuthModule,
    ShareModule,
    FileModule,
    EmailModule,
    PrismaModule,
    JobsModule,
    UserModule,
    ThrottlerModule.forRoot(throttlerOptions),
    ScheduleModule.forRoot(),
    ClamScanModule,
    ReverseShareModule,
    OAuthModule,
    AppCacheModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
