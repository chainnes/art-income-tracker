import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  parseFreeTenderRss,
  parseHimalayasJobs,
  parseIndieBridgeAtom,
  parseJobicyJobs,
  parseOnlyHiringJobs,
  parseWwrRss,
} from "../src/lib/parsers";

function fixture(name: string): string {
  return readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");
}

describe("source parsers", () => {
  it("parses Only Hiring art jobs and drops high scam scores", () => {
    const items = parseOnlyHiringJobs(JSON.parse(fixture("onlyhiring.json")));
    expect(items.map((item) => item.sourceId)).toEqual(["art1", "voiceclone"]);
    expect(items[0].category).toBe("art_design");
    expect(items[0].payOrCost).toContain("PayPal");
  });

  it("parses Jobicy design listings", () => {
    const items = parseJobicyJobs(JSON.parse(fixture("jobicy.json")));
    expect(items).toHaveLength(1);
    expect(items[0].link).toContain("jobicy.com");
    expect(items[0].deadline).toBe("2027-01-24");
  });

  it("parses Himalayas creative jobs", () => {
    const items = parseHimalayasJobs(JSON.parse(fixture("himalayas.json")));
    expect(items[0].title).toBe("Video Editor");
    expect(items[0].locationText).toContain("Philippines");
  });

  it("parses We Work Remotely RSS and keeps creative items", () => {
    const items = parseWwrRss(fixture("wwr-design.xml"));
    expect(items).toHaveLength(1);
    expect(items[0].title).toContain("Illustrator");
  });

  it("parses IndieBridge and FreeTender contest feeds", () => {
    const contests = parseIndieBridgeAtom(fixture("indiebridge.xml"));
    const grants = parseFreeTenderRss(fixture("freetender.xml"));
    expect(contests[0].deadline).toBe("2027-01-15");
    expect(grants).toHaveLength(1);
    expect(grants[0].category).toBe("contest_grant");
  });
});
