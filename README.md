# agentpaw avatars

Extra characters for [agentpaw](https://github.com/clowneon1/agentpaw), a desktop pet for Claude Code.
Meet them all at **[agentpaw.codepenguin.in](https://agentpaw.codepenguin.in/)**.

The app lists what is in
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

4. Run `npm install` once, then `npm run build`. It makes the preview and updates the catalog.

Then [send it in](#send-it-in).

- **categories:** one or more ids from `categories.json`. The avatar shows up under each of them.
- **tags:** up to 8 free words for search, or an empty list.
- **license:** `CC0-1.0`, `CC-BY-4.0` or `MIT`.
- **version:** raise it by 1 whenever `sheet.png` changes.

Only original characters: nothing from films, games, brands or real people.

## Send it in

Anyone can add an avatar. You need a GitHub account, Git and Node.js 22 or newer.

1. Press **Fork** at the top of this page, then get your copy and start a branch:

   ```
   git clone https://github.com/<your-user>/agentpaw-avatars
   cd agentpaw-avatars
   npm install
   git switch -c add-fox
   ```

2. [Add your avatar](#add-an-avatar), then check it. Both must pass; the pull request runs them too:

   ```
   npm run check
   npm test
   ```

3. Commit everything, including `preview.png` and `catalog.json`, and push:

   ```
   git add avatars/fox catalog.json
   git commit -m "Add Fox"
   git push -u origin add-fox
   ```

4. Open your fork on GitHub and press **Compare & pull request**. Leave the base as `main`. Say who
   drew the character and how, and add a picture of the sheet.

One avatar per pull request, please. If `catalog.json` conflicts with a newer avatar, update your
branch from `main` and run `npm run build` again. Once it is merged, the avatar shows up in the app's
gallery; there is no app update to wait for.

Found a problem, or have an idea but no drawing? [Open an issue](https://github.com/clowneon1/agentpaw-avatars/issues).

## Add a category

Add a line to `categories.json` and run `npm run build`. Existing avatars do not move.

## Ideas

See [IDEAS.md](IDEAS.md). The code and docs are [MIT](LICENSE); each avatar has its own license.
