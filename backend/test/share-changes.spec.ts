import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type {} from "cookie-parser"; // declares request.cookies

// The app reads this once, when the first of its files is imported below
const dataDirectory = mkdtempSync(path.join(os.tmpdir(), "share-changes-"));
process.env.DATA_DIRECTORY = dataDirectory;
test.after(() => fs.rm(dataDirectory, { recursive: true }));

test("a share without an owner can only be changed until it's completed", async () => {
  const { ShareOwnerGuard } =
    await import("../src/share/guard/shareOwner.guard");
  const canChange = (uploadLocked: boolean, user?: any) => {
    const share = { creatorId: null, uploadLocked };
    const request = { params: { id: "from-client" }, cookies: {}, user };
    const guard = new ShareOwnerGuard(
      { get: () => false } as any,
      { share: { findUnique: async () => share } } as any,
    );
    return guard.canActivate({
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({}),
      }),
    } as any);
  };

  assert.equal(await canChange(false), true);
  assert.equal(await canChange(true), false);
  assert.equal(await canChange(true, { id: "someone else" }), false);
  assert.equal(await canChange(true, { isAdmin: true }), true);
});

test("a file removed from a share doesn't stay in its zip", async () => {
  const { ShareService } = await import("../src/share/share.service");
  const { FileService } = await import("../src/file/file.service");
  const { SHARE_DIRECTORY } = await import("../src/constants");

  const directory = path.join(SHARE_DIRECTORY, "edited");
  await fs.mkdir(directory, { recursive: true });
  const addFile = async (id: string) => {
    await fs.writeFile(path.join(directory, id), id);
    return { id, name: `${id}.txt` };
  };
  const zipExists = async () =>
    (await fs.readdir(directory)).some((file) => file.startsWith("archive"));

  const keep = await addFile("0b4a3a0e-5d0f-4a55-9d3f-6f0a5f0f1a01");
  const remove = await addFile("0b4a3a0e-5d0f-4a55-9d3f-6f0a5f0f1a02");
  const prisma = {
    file: {
      findMany: async () => [keep, remove],
      findFirst: async () => remove,
      delete: async () => undefined,
    },
    share: { update: async () => undefined },
  } as any;
  const config = { get: () => 0 } as any;
  const shareService = Object.assign(Object.create(ShareService.prototype), {
    prisma,
    config,
  });

  // removed after the zip was made
  assert.equal(await shareService.createZip("edited"), true);
  assert.equal(await zipExists(), true);
  await new FileService(prisma, config).remove("edited", remove.id);
  assert.equal(await zipExists(), false);

  // removed while the zip is being made, so it's gone once the zip is finished
  const late = await addFile("0b4a3a0e-5d0f-4a55-9d3f-6f0a5f0f1a03");
  const lists = [[keep, late], [keep]];
  prisma.file.findMany = async () => lists.shift();
  assert.equal(await shareService.createZip("edited"), false);
  assert.equal(await zipExists(), false);
});
