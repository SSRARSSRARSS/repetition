# Repetition CLI

`repetition.py` is a standalone Python 3 (stdlib only) command line utility for
reading and writing the Repetition app's SQLite database. It uses the same
schema as the Tauri app (`rcat` categories, `ritems` items) and prints JSON.

## Database path

Resolution order:

1. `--db PATH` (global or on a leaf command)
2. `REPETITION_DB` environment variable
3. Default Tauri app data path for `com.ssrarss.repetition-ssrarss-desktop`:
   - macOS: `~/Library/Application Support/com.ssrarss.repetition-ssrarss-desktop/app.db`
   - Linux: `~/.local/share/com.ssrarss.repetition-ssrarss-desktop/app.db`
   - Windows: `%APPDATA%\com.ssrarss.repetition-ssrarss-desktop\app.db`

If the database does not exist, the schema is created automatically on first
open (existing data is untouched).

## Commands

```sh
# Categories
./cmd/repetition.py categories list
./cmd/repetition.py categories get <id-or-name>
./cmd/repetition.py categories add "Chinese" --background "写,中国,汉语"
./cmd/repetition.py categories update 4 --name "Mandarin" --background "中,国"
./cmd/repetition.py categories delete 4

# Items
./cmd/repetition.py items list
./cmd/repetition.py items list --category Chinese
./cmd/repetition.py items list --category 4 --type typing --limit 10 --offset 0
./cmd/repetition.py items get 1
./cmd/repetition.py items add \
  --category Chinese \
  --item "中国" \
  --descriptor "The middle country." \
  --type typing,choice \
  --answer "China" \
  --fanswers "USA,UK,Poland"
./cmd/repetition.py items update 1 --answer "China" --type choice,typing
./cmd/repetition.py items delete 1
./cmd/repetition.py items random --category Chinese
```

For large values such as base64 images, read the value from a file instead of
passing it as a shell argument:

```sh
./cmd/repetition.py items add --category Math --item-file image.b64 \
  --type img --answer "Tokio"
./cmd/repetition.py items update 305 --item-file image.b64
```

Use `--compact` for single-line JSON. List-like arguments (`--background`,
`--type`, `--fanswers`) accept comma-separated values, repeated flags, or a
JSON array. Item types are validated against `typing`, `choice`, `reversible`,
and `img`.

## Output and errors

- Success: JSON written to stdout and exit code `0` (a missing random item
  prints `null`).
- Errors: `error: ...` on stderr and exit code `1`.
