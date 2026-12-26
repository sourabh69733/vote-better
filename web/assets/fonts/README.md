Fonts for share images and link previews, rendered by `web/lib/share/render.tsx`. Both are under the SIL Open Font License 1.1.

- Archivo by Omnibus-Type, for titles and big numbers: https://github.com/Omnibus-Type/Archivo/blob/master/OFL.txt
  `ArchivoCondensed-800.ttf` is weight 800 at 75% width, the same cut as the titles on the Ballot pages.
- Plus Jakarta Sans by Tokotype, for text: https://github.com/tokotype/PlusJakartaSans/blob/master/OFL.txt
  Weights 500 and 700.

The image renderer reads neither woff2 nor variable fonts, so these are static files made on 2026-12-26 from the variable
fonts that `next/font` downloads from Google Fonts during a build (`.next/static/media`). For each face, fontTools fixed
the axes (`fontTools.varLib.instancer`) and joined the Latin and Latin Extended subsets (`fontTools.merge`), which
cover the rupee sign and accented names. The word "Condensed" is only in the file name here.
