import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_PATH = join(__dirname, "data", "directory.json");

// Load directory data once at startup
const { entries } = JSON.parse(readFileSync(DATA_PATH, "utf8"));

// Helper: case-insensitive includes check
const includes = (str, term) =>
  str?.toLowerCase().includes(term.toLowerCase());

// -------------------------------------------------------
// Server setup
// -------------------------------------------------------
const server = new McpServer({
  name: "json-directory-mcp",
  version: "1.0.0",
});

// -------------------------------------------------------
// TOOL 1: search_directory
// Full-text search across name, description, tags, type
// -------------------------------------------------------
server.tool(
  "search_directory",
  "Search the directory by keyword. Searches name, description, tags, and type fields.",
  { keyword: z.string().describe("The keyword to search for") },
  async ({ keyword }) => {
    const results = entries.filter(
      (e) =>
        includes(e.name, keyword) ||
        includes(e.description, keyword) ||
        includes(e.type, keyword) ||
        e.tags.some((t) => includes(t, keyword))
    );
    return {
      content: [
        {
          type: "text",
          text:
            results.length === 0
              ? `No results found for "${keyword}".`
              : `Found ${results.length} result(s) for "${keyword}":\n\n` +
                results
                  .map(
                    (e) =>
                      `- **${e.name}** (${e.type})\n  Section: ${e.section} | Page: ${e.page}\n  ${e.reach ? `Reach: ${e.reach}\n  ` : ""}URL: ${e.url}\n  Tags: ${e.tags.join(", ")}`
                  )
                  .join("\n\n"),
        },
      ],
    };
  }
);

// -------------------------------------------------------
// TOOL 2: get_by_section
// Returns all entries in a named section
// -------------------------------------------------------
server.tool(
  "get_by_section",
  "Get all directory entries in a specific section.",
  { section: z.string().describe("The section name to look up") },
  async ({ section }) => {
    const results = entries.filter((e) => includes(e.section, section));
    return {
      content: [
        {
          type: "text",
          text:
            results.length === 0
              ? `No entries found in section "${section}".`
              : `${results.length} entries in "${section}":\n\n` +
                results
                  .map((e) => `- **${e.name}** | ${e.type} | ${e.url}`)
                  .join("\n"),
        },
      ],
    };
  }
);

// -------------------------------------------------------
// TOOL 3: get_by_page
// Returns all entries from a specific page/category
// -------------------------------------------------------
server.tool(
  "get_by_page",
  "Get all directory entries from a specific page or category.",
  { page: z.string().describe("The page name to look up") },
  async ({ page }) => {
    const results = entries.filter((e) => includes(e.page, page));
    return {
      content: [
        {
          type: "text",
          text:
            results.length === 0
              ? `No entries found for page "${page}".`
              : `${results.length} entries on "${page}":\n\n` +
                results
                  .map(
                    (e) =>
                      `- **${e.name}** | ${e.section} | ${e.link_type === "affiliate" ? "AFFILIATE" : "direct"}`
                  )
                  .join("\n"),
        },
      ],
    };
  }
);

// -------------------------------------------------------
// TOOL 4: get_by_tag
// Returns all entries matching a specific tag
// -------------------------------------------------------
server.tool(
  "get_by_tag",
  "Get all directory entries that have a specific tag.",
  { tag: z.string().describe("The tag to filter by (e.g. 'freelance', 'remote', 'legal')") },
  async ({ tag }) => {
    const results = entries.filter(
      (e) => e.tags.some((t) => includes(t, tag))
    );
    return {
      content: [
        {
          type: "text",
          text:
            results.length === 0
              ? `No entries found with tag "${tag}".`
              : `${results.length} entries tagged "${tag}":\n\n` +
                results
                  .map(
                    (e) =>
                      `- **${e.name}** | ${e.type}\n  Section: ${e.section} | Page: ${e.page}\n  URL: ${e.url}`
                  )
                  .join("\n\n"),
        },
      ],
    };
  }
);

// -------------------------------------------------------
// TOOL 5: get_affiliate_links
// Returns all affiliate entries grouped by vendor
// -------------------------------------------------------
server.tool(
  "get_affiliate_links",
  "Get all affiliate links in the directory, grouped by vendor. Useful for monetization audits.",
  {},
  async () => {
    const affiliates = entries.filter((e) => e.link_type === "affiliate");
    if (affiliates.length === 0) {
      return {
        content: [{ type: "text", text: "No affiliate links found in the directory." }],
      };
    }
    const byVendor = affiliates.reduce((acc, e) => {
      const key = e.affiliate_vendor || "unknown";
      acc[key] = acc[key] || [];
      acc[key].push(e);
      return acc;
    }, {});

    const output = Object.entries(byVendor)
      .map(
        ([vendor, items]) =>
          `**Vendor: ${vendor}**\n` +
          items
            .map((e) => `  - ${e.name} (${e.page} / ${e.section})\n    ${e.url}`)
            .join("\n")
      )
      .join("\n\n");

    return {
      content: [
        {
          type: "text",
          text: `${affiliates.length} affiliate link(s) found:\n\n${output}`,
        },
      ],
    };
  }
);

// -------------------------------------------------------
// TOOL 6: find_gaps
// Sections ranked by entry count, tags with only 1 entry
// -------------------------------------------------------
server.tool(
  "find_gaps",
  "Analyze the directory for gaps - returns sections ranked by entry count (fewest first) and tags that only appear once. Useful for identifying where to add content.",
  {},
  async () => {
    const sectionCounts = entries.reduce((acc, e) => {
      acc[e.section] = (acc[e.section] || 0) + 1;
      return acc;
    }, {});

    const sectionAffiliates = entries
      .filter((e) => e.link_type === "affiliate")
      .reduce((acc, e) => {
        acc[e.section] = (acc[e.section] || 0) + 1;
        return acc;
      }, {});

    const ranked = Object.entries(sectionCounts).sort((a, b) => a[1] - b[1]);

    const output = ranked
      .map(([section, count]) => {
        const affiliateCount = sectionAffiliates[section] || 0;
        const flag =
          affiliateCount === 0
            ? " [no affiliate options]"
            : ` [${affiliateCount} affiliate(s)]`;
        return `${count} entries - ${section}${flag}`;
      })
      .join("\n");

    const tagCounts = entries.reduce((acc, e) => {
      e.tags.forEach((t) => {
        acc[t] = (acc[t] || 0) + 1;
      });
      return acc;
    }, {});
    const rareTags = Object.entries(tagCounts)
      .filter(([, count]) => count === 1)
      .map(([tag]) => tag)
      .slice(0, 20);

    return {
      content: [
        {
          type: "text",
          text:
            `**Section entry counts (fewest first):**\n${output}\n\n` +
            `**Tags with only 1 entry (potential content gaps):**\n${rareTags.join(", ")}`,
        },
      ],
    };
  }
);

// -------------------------------------------------------
// TOOL 7: get_section_list
// Returns all unique sections and pages
// -------------------------------------------------------
server.tool(
  "get_section_list",
  "Get a full list of all sections and pages in the directory. Use this to orient yourself before querying specific sections or pages.",
  {},
  async () => {
    const pages = [...new Set(entries.map((e) => e.page))].sort();
    const sections = [...new Set(entries.map((e) => e.section))].sort();

    return {
      content: [
        {
          type: "text",
          text:
            `**Pages (${pages.length}):**\n${pages.map((p) => `- ${p}`).join("\n")}\n\n` +
            `**Sections (${sections.length}):**\n${sections.map((s) => `- ${s}`).join("\n")}`,
        },
      ],
    };
  }
);

// -------------------------------------------------------
// TOOL 8: get_entry_by_id
// Look up a single entry by its ID slug
// -------------------------------------------------------
server.tool(
  "get_entry_by_id",
  "Look up a single directory entry by its unique ID slug.",
  { id: z.string().describe("The entry ID slug") },
  async ({ id }) => {
    const entry = entries.find((e) => e.id === id);
    if (!entry) {
      return {
        content: [{ type: "text", text: `No entry found with id "${id}".` }],
      };
    }
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(entry, null, 2),
        },
      ],
    };
  }
);

// -------------------------------------------------------
// Start server
// -------------------------------------------------------
const transport = new StdioServerTransport();
await server.connect(transport);
