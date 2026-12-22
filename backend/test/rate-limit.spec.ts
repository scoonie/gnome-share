import test from "node:test";
import assert from "node:assert/strict";
import { Reflector } from "@nestjs/core";
import {
  minutes,
  ThrottlerException,
  ThrottlerGuard,
  ThrottlerStorageService,
} from "@nestjs/throttler";
import type {} from "cookie-parser"; // declares request.cookies for ShareController
import { throttlerOptions } from "../src/app.module";
import { AuthController } from "../src/auth/auth.controller";
import { ShareController } from "../src/share/share.controller";

// Sends requests through the real guard, using the app's options and the limits set
// on the real routes
async function createVisitor() {
  const guard = new ThrottlerGuard(
    throttlerOptions,
    new ThrottlerStorageService(),
    new Reflector(),
  );
  await guard.onModuleInit();

  return (controller: any, route: string, body: object, ip = "192.0.2.1") =>
    guard.canActivate({
      getClass: () => controller,
      getHandler: () => controller.prototype[route],
      switchToHttp: () => ({
        getRequest: () => ({ ip, body, headers: {} }),
        getResponse: () => ({ header: () => {} }),
      }),
    } as any);
}

const passwordRoutes: [any, string][] = [
  [AuthController, "signIn"],
  [AuthController, "signInTotp"],
  [AuthController, "resetPassword"],
  [ShareController, "getShareToken"],
];

for (const [controller, route] of passwordRoutes) {
  test(`${route} allows 20 passwords, then blocks for 5 minutes`, async (t) => {
    t.mock.timers.enable({ apis: ["Date"] });
    const send = await createVisitor();
    const attempt = (ip?: string) =>
      send(controller, route, { password: "guess" }, ip);

    for (let i = 0; i < 20; i++) await attempt();
    await assert.rejects(attempt(), ThrottlerException);
    await attempt("192.0.2.2"); // other visitors aren't affected

    t.mock.timers.tick(minutes(5) - 1000);
    await assert.rejects(attempt(), ThrottlerException);

    t.mock.timers.tick(1000);
    await attempt();
  });
}

test("only passwords count towards the limit on a share", async (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  const send = await createVisitor();
  const open = () => send(ShareController, "getShareToken", {});
  const tryPassword = () =>
    send(ShareController, "getShareToken", { password: "guess" });

  for (let i = 0; i < 500; i++) await open();
  for (let i = 0; i < 20; i++) await tryPassword();
  await open();
  await assert.rejects(tryPassword(), ThrottlerException);
  await open();
});
