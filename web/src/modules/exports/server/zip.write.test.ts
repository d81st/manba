import { describe, expect, it } from "vitest";
import { readZipText } from "./zip.read";
import { crc32, writeZip } from "./zip.write";

describe("writeZip", () => {
  it("counts the checksum of the standard", () => {
    expect(crc32(Buffer.from("123456789"))).toBe(0xcbf43926);
  });

  it("gives back every file, stored and compressed", () => {
    const zip = writeZip([
      { path: "mimetype", data: Buffer.from("application/epub+zip"), stored: true },
      { path: "book/текст.txt", data: Buffer.from("نص ".repeat(1000)) },
    ]);
    expect(zip.toString("latin1", 30, 58)).toBe("mimetypeapplication/epub+zip");
    expect(readZipText(zip, "mimetype")).toBe("application/epub+zip");
    expect(readZipText(zip, "book/текст.txt")).toBe("نص ".repeat(1000));
  });
});
