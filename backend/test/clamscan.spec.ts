import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { AddressInfo, createServer } from "node:net";
import os from "node:os";
import path from "node:path";

// Stands in for ClamAV. Like the real one, it drops the connection when a file is
// over its size limit.
const clamav = createServer((socket) => {
  let received = "";
  socket.on("data", (data) => {
    received += data.toString("latin1");
    if (received === "PING") {
      socket.end("PONG\n");
    } else if (received.includes("too big")) {
      socket.resetAndDestroy();
    } else if (received.endsWith("\0\0\0\0")) {
      const result = received.includes("virus") ? "Test-Virus FOUND" : "OK";
      socket.end(`stream: ${result}\0`);
    }
  });
});

test("a file that can't be scanned doesn't stop other files being scanned", async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "clamscan-"));
  await new Promise<void>((done) => clamav.listen(0, "127.0.0.1", done));
  t.after(async () => {
    clamav.close();
    await fs.rm(directory, { recursive: true });
  });

  process.env.DATA_DIRECTORY = directory;
  process.env.CLAMAV_HOST = "127.0.0.1";
  process.env.CLAMAV_PORT = `${(clamav.address() as AddressInfo).port}`;
  const { ClamScanService } = await import("../src/clamscan/clamscan.service");
  const scanner = new ClamScanService(
    {} as any,
    { file: { findUnique: async () => null } } as any,
  );

  const scan = async (share: string, files: string[]) => {
    const shareDirectory = path.join(directory, "uploads/shares", share);
    await fs.mkdir(shareDirectory, { recursive: true });
    for (const file of files) {
      await fs.writeFile(path.join(shareDirectory, file), file);
    }
    const infected = await scanner.check(share);
    return infected.map((file) => file.id).sort();
  };

  // in the same share, whichever order the files are read in
  assert.deepEqual(
    await scan("mixed", [
      "virus 1",
      "too big 1",
      "virus 2",
      "too big 2",
      "virus 3",
    ]),
    ["virus 1", "virus 2", "virus 3"],
  );
  // and in shares uploaded later
  assert.deepEqual(await scan("later", ["virus"]), ["virus"]);
});
