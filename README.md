# json-directory-mcp

An MCP (Model Context Protocol) server that makes any JSON-based directory queryable by Claude. Drop in your own data and Claude can search, filter, analyze gaps, and audit affiliate links - no manual copy-paste required.

Built from the data layer powering [incomespectrum.com](https://incomespectrum.com), generalized for any directory project.

---

## What it does

Claude gets 8 tools for working with your directory:

| Tool | What it does |
|---|---|
| `search_directory` | Full-text search across name, description, tags, and type |
| `get_by_section` | All entries in a named section |
| `get_by_page` | All entries from a specific page or category |
| `get_by_tag` | All entries matching a tag |
| `get_affiliate_links` | All affiliate entries grouped by vendor |
| `find_gaps` | Sections ranked by entry count + tags with only 1 entry |
| `get_section_list` | Full list of all sections and pages |
| `get_entry_by_id` | Single entry lookup by slug |

---

## Setup

### 1. Clone and install

```bash
git clone https://github.com/ailanaz/json-directory-mcp.git
cd json-directory-mcp
npm install
```

### 2. Add your data

Replace `data/directory.json` with your own data. The included file has 10 sample entries so the server works immediately after install - swap it out when you're ready.

Your JSON must follow this structure:

```json
{
  "meta": {
    "name": "My Directory",
    "total_entries": 100
  },
  "entries": [
    {
      "id": "unique-slug",
      "name": "Entry Name",
      "type": "Entry Type",
      "description": "What this resource is and who it is for.",
      "url": "https://example.com/",
      "tags": ["tag1", "tag2"],
      "section": "Section Name",
      "page": "page-name",
      "reach": "Global",
      "link_type": "direct",
      "affiliate_vendor": null
    }
  ]
}
```

**Field reference:**

| Field | Required | Notes |
|---|---|---|
| `id` | Yes | Unique slug, lowercase, no spaces |
| `name` | Yes | Display name |
| `type` | Yes | Resource category (e.g. "Platform", "Tool", "Program") |
| `description` | Yes | Plain text description |
| `url` | Yes | Full URL |
| `tags` | Yes | Array of strings |
| `section` | Yes | Grouping within a page |
| `page` | Yes | Which page/category this entry belongs to |
| `reach` | No | Geographic scope (e.g. "Global", "National", "Texas") |
| `link_type` | No | `"direct"`, `"affiliate"`, or `"internal"` |
| `affiliate_vendor` | No | Vendor slug or `null` |

See `data/example.json` for a working 10-entry sample.

### 3. Connect to Claude Desktop

Open your Claude Desktop config file:

- Mac: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

Add the following under `mcpServers`:

```json
{
  "mcpServers": {
    "json-directory-mcp": {
      "command": "/usr/local/bin/node",
      "args": ["/path/to/json-directory-mcp/server.js"]
    }
  }
}
```

Replace `/path/to/json-directory-mcp/` with the actual path where you cloned the repo.

On Mac you can find your Node path by running `which node` in Terminal.

### 4. Restart Claude Desktop

Quit and reopen Claude Desktop. The MCP server connects on startup.

---

## Example prompts

Once connected, try these in Claude Desktop:

- "Find gaps in my directory"
- "Show me all affiliate links"
- "What do I have tagged with 'freelance'?"
- "List all sections and pages"
- "Search for anything related to funding"

---

## License

MIT
