import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test.use({ channel: process.env.CHROME_CHANNEL || "chrome" });

test("the built ES module loads in a browser", async ({ page }) => {
  const source = readFileSync("dist/falcongl.js", "utf8");
  const loaded = await page.evaluate(async (code) => {
    const url = URL.createObjectURL(
      new Blob([code], { type: "text/javascript" }),
    );
    try {
      return typeof (await import(url));
    } finally {
      URL.revokeObjectURL(url);
    }
  }, source);
  expect(loaded).toBe("object");
});
