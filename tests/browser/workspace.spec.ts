import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { SAMPLE_QUESTION } from "../../lib/document/limits";

test("sample search, citations, export, chat isolation and refresh", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("link", { name: "Try a sample PDF" }).click();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("button", { name: SAMPLE_QUESTION }).click();
  await expect(page.getByRole("blockquote")).toContainText("18%");
  await expect(page.locator("summary")).toContainText("Page 2");
  const file = page.waitForEvent("download");
  await page.getByLabel("Export chat").click();
  const text = await readFile(await (await file).path(), "utf8");
  expect(text).toContain("Page 2");
  expect(text).not.toContain("gearbox");
  const history = page.getByRole("navigation", { name: "Chat history" });
  await page
    .getByRole("button", { name: "New chat", exact: true })
    .first()
    .click();
  await expect(page.getByText("What are you reading?")).toBeVisible();
  await page.locator("input[type=file]").setInputFiles({
    name: "notes.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("The airport is in Zurich."),
  });
  await expect(page.getByText("notes.md", { exact: true })).toBeVisible();
  await page
    .getByLabel("Question", { exact: true })
    .fill("Where is the airport?");
  await page.getByLabel("Send question").click();
  await expect(
    page.locator("article p").filter({ hasText: "The airport is in Zurich." }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Quoted directly");
  await history
    .getByRole("button", { name: "Wind farm review", exact: true })
    .click();
  await page.reload();
  await expect(page.getByRole("blockquote")).toContainText("18%");
  await expect(page.getByText("The airport is in Zurich.")).toHaveCount(0);
  await page.getByLabel("Rename Wind farm review").click();
  await page.getByLabel("Chat title").fill("Wind notes");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(history.getByText("Wind notes")).toBeVisible();
  await history.getByLabel("Delete Wind notes").click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(history.getByText("Wind notes")).toHaveCount(0);
  await expect(
    page.locator("article p").filter({ hasText: "The airport is in Zurich." }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("theme persists, mobile drawer and input fit small displays", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByLabel("Toggle theme").click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("link", { name: "Open workspace", exact: true }).click();
  await page.getByLabel("Open chat history").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Question", { exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.locator("input[type=file]").setInputFiles({
    name: "fake.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("not a PDF"),
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "does not contain a PDF" }),
  ).toBeVisible();
});

test("only retrieved passages reach chat and an inline citation opens the correct source", async ({
  page,
}) => {
  let pages: number[] = [];
  await page.route("**/api/chat", async (route) => {
    pages = route
      .request()
      .postDataJSON()
      .sources.map((s: { page: number }) => s.page);
    await route.fulfill({
      contentType: "application/x-ndjson",
      body: '{"token":"It rose by **18%** [1]."}\n{"done":true}\n',
    });
  });
  await page.goto("/dashboard?sample=wind");
  await page.getByRole("button", { name: SAMPLE_QUESTION }).click();
  await page.getByLabel("Show source 1").click();
  await expect(page.locator("blockquote")).toBeVisible();
  expect(pages).toEqual([2]);
  await page.getByLabel("Question", { exact: true }).fill("Volcanology");
  await page.getByLabel("Send question").click();
  await expect(
    page.getByText(/couldn't find a matching passage/),
  ).toBeVisible();
});

test("a slow answer can be stopped and retried without duplicating the question", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/chat", async (route) => {
    if (++calls === 1) return;
    await route.fulfill({
      contentType: "application/x-ndjson",
      body: '{"token":"Ready"}\n{"done":true}\n',
    });
  });
  await page.goto("/dashboard");
  await page.getByLabel("Question", { exact: true }).fill("test stop");
  const requested = page.waitForRequest("**/api/chat");
  await page.getByLabel("Send question").click();
  await requested;
  await page.getByLabel("Stop generating").click();
  await expect(page.getByText("Generation stopped.")).toBeVisible();
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("Ready", { exact: true })).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Messages" })
      .getByText("test stop", { exact: true }),
  ).toHaveCount(1);
});

test("an answer completes in the original chat while another chat is open", async ({
  page,
}) => {
  let finish!: () => void;
  const release = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await page.route("**/api/chat", async (route) => {
    await release;
    await route.fulfill({
      contentType: "application/x-ndjson",
      body: '{"token":"First reply"}\n{"done":true}\n',
    });
  });
  await page.goto("/dashboard");
  await page.getByLabel("Question", { exact: true }).fill("First thread");
  await page.getByLabel("Send question").click();
  await expect(page.getByLabel("Stop generating")).toBeVisible();
  await page.getByRole("button", { name: "New chat", exact: true }).click();
  finish();
  await expect(page.getByText("What are you reading?")).toBeVisible();
  await expect(page.getByText("First reply")).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "Chat history" })
    .getByText("First thread", { exact: true })
    .click();
  await expect(page.getByText("First reply")).toBeVisible();
});

test("an interrupted AI response leaves a concise cited quote", async ({
  page,
}) => {
  await page.route("**/api/chat", (route) =>
    route.fulfill({
      contentType: "application/x-ndjson",
      body: '{"token":"unfinished"}\n{"error":"The AI response was interrupted."}\n',
    }),
  );
  await page.goto("/dashboard?sample=wind");
  await page.getByRole("button", { name: SAMPLE_QUESTION }).click();
  await expect(page.getByText("Retry AI answer")).toBeVisible();
  await expect(page.locator("article p").first()).toHaveText(
    "Energy output increased by 18% after the team adjusted the turbine blades. [1]",
  );
  await expect(page.getByText("unfinished")).toHaveCount(0);
  await page.getByLabel("Show source 1").click();
  await expect(page.locator("summary")).toContainText("Page 2");
  await expect(page.getByRole("blockquote")).toBeVisible();
});

test("Agents mode shows a reviewed answer and keeps source links on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.route("**/api/chat", async (route) => {
    expect(route.request().postDataJSON().team).toBe(true);
    await route.fulfill({
      contentType: "application/x-ndjson",
      body: '{"stage":"Reviewer"}\n{"token":"18% [1]"}\n{"done":true}\n',
    });
  });
  await page.goto("/dashboard?sample=wind");
  await page.getByRole("button", { name: "Agents", exact: true }).click();
  await page.getByRole("button", { name: SAMPLE_QUESTION }).click();
  await expect(page.getByText(/Draft reviewed/)).toBeVisible();
  await page.getByLabel("Show source 1").click();
  await expect(page.locator("summary")).toContainText("Page 2");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});
test("a measured change is cited and exported without contacting a provider", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/chat", async (route) => {
    calls++;
    await route.abort();
  });
  await page.goto("/dashboard");
  await page.locator("input[type=file]").setInputFiles({
    name: "Garden.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Rooftop greenhouse weekly freshwater use\nBefore 1,250 litres\nAfter 875 litres",
    ),
  });
  await page.getByRole("button", { name: "Agents", exact: true }).click();
  await page
    .getByLabel("Question", { exact: true })
    .fill(
      "How much did weekly freshwater use in the rooftop greenhouse decrease?",
    );
  await page.getByLabel("Send question").click();
  await expect(page.getByText("Decrease of 375 litres (30%)")).toBeVisible();
  await page.getByLabel("Show source 1").click();
  await expect(page.getByRole("blockquote")).toContainText("875 litres");
  await page.reload();
  await expect(page.getByText("Calculated from your document")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByLabel("Export chat").click();
  expect(await readFile(await (await download).path(), "utf8")).toContain(
    "375 litres (30%)",
  );
  expect(calls).toBe(0);
});

test("an unavailable reviewer cannot erase a ranked answer", async ({
  page,
}) => {
  await page.route("**/api/chat", async (route) => {
    const data = route.request().postDataJSON();
    expect(data.audit.average).toBe("75.00%");
    await route.fulfill({ status: 429, json: { error: "busy" } });
  });
  await page.goto("/dashboard");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "Metrics.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(
        "Service times\nDesk staff introduced a ticket system.\nBefore 20 minutes\nAfter 5 minutes",
      ),
    });
  await page.getByRole("button", { name: "Agents", exact: true }).click();
  await page
    .getByLabel("Question", { exact: true })
    .fill("Rank all experiments in a table by percentage reduction");
  await page.getByLabel("Send question").click();
  await expect(page.getByText(/Local calculation only/)).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody")).toContainText("75.00%");
  await page.getByLabel("Show source 1").click();
  await expect(page.getByRole("blockquote")).toContainText("Before 20 minutes");
});
