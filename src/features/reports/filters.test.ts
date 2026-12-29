import { describe, expect, it } from "vitest";
import { isUuid, pageWindow, parseReportFilters, searchFilter } from "./filters";

describe("parseReportFilters", () => {
  it("uses safe defaults for missing or invalid values", () => {
    expect(parseReportFilters({ status: "hacked", page: "-2" })).toEqual({
      q: "",
      category: "",
      status: "",
      page: 1,
    });
  });

  it("trims the search and takes the first repeated value", () => {
    const filters = parseReportFilters({ q: ["  pipe  ", "x"], status: "resolved" });
    expect(filters.q).toBe("pipe");
    expect(filters.status).toBe("resolved");
  });
});

describe("searchFilter", () => {
  it("searches both title and suburb", () => {
    expect(searchFilter("pipe")).toBe('title.ilike."%pipe%",suburb.ilike."%pipe%"');
  });

  it("keeps commas, brackets and quotes inside the quoted value", () => {
    expect(searchFilter('a",id.gt.0)')).toBe(
      'title.ilike."%a\\",id.gt.0)%",suburb.ilike."%a\\",id.gt.0)%"',
    );
  });

  it("treats wildcard characters as ordinary text", () => {
    expect(searchFilter("50%*")).toBe('title.ilike."%50\\\\%%",suburb.ilike."%50\\\\%%"');
  });
});

describe("pageWindow", () => {
  it("clamps a page number that is too high to the last page", () => {
    expect(pageWindow(3, 9, 2)).toEqual({ page: 2, pageCount: 2, from: 2 });
  });

  it("starts on page 1 when there is nothing to show", () => {
    expect(pageWindow(0, 4)).toEqual({ page: 1, pageCount: 1, from: 0 });
  });
});

describe("isUuid", () => {
  it("accepts a uuid and refuses anything else", () => {
    expect(isUuid("2bbbfff0-8e43-4fed-b7c9-d53d776d81e9")).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
    expect(isUuid("1; drop table reports")).toBe(false);
    expect(isUuid("")).toBe(false);
  });
});
