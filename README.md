# agentpaw avatars

Extra characters for [agentpaw](https://github.com/clowneon1/agentpaw). The app lists what is in
`catalog.json`; each user downloads only the ones they pick.

```
categories.json          the categories, in the order the gallery shows them
catalog.json             made by `npm run build`; never edit it by hand
avatars/<id>/
  avatar.json            you write this
  sheet.png              you add this
  preview.png            made by `npm run build`
```

## Add an avatar

1. Make a folder in `avatars/`. Its name is the avatar's id: `a-z`, `0-9` and dashes. Never rename it later.
2. Add `sheet.png`: 3072 x 3744 px, 16 columns by 18 rows, transparent background. The
   [sheet guide](https://github.com/clowneon1/agentpaw/blob/main/docs/SHEET-PROMPT.md) says what goes where.
3. Add `avatar.json`:

   ```json
   {
     "name": "Fox",
     "categories": ["animals", "pets"],
     "tags": ["forest", "orange"],
     "description": "A small fox with a very big tail.",
     "author": "your-name",
     "license": "CC-BY-4.0",
     "version": 1
   }
   ```

4. Run `npm install` once, then `npm run build`. Commit everything, or open a pull request.

- **categories:** one or more ids from `categories.json`. The avatar shows up under each of them.
- **tags:** up to 8 free words for search, or an empty list.
- **license:** `CC0-1.0`, `CC-BY-4.0` or `MIT`.
- **version:** raise it by 1 whenever `sheet.png` changes.

Only original characters: nothing from films, games, brands or real people.

## Add a category

Add a line to `categories.json` and run `npm run build`. Existing avatars do not move.

## Ideas

See [IDEAS.md](IDEAS.md). The code and docs are [MIT](LICENSE); each avatar has its own license.
