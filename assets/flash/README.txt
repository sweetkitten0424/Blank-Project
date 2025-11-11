Place your Flash .swf files in this folder to use with the Ruffle emulator.

Example:
- example.swf  -> referenced by games/flash_example.html

Notes:
- Ruffle is loaded automatically via js/main.js (https://unpkg.com/@ruffle-rs/ruffle).
- You can embed SWFs using the custom element:
    <ruffle-player src="../assets/flash/example.swf"></ruffle-player>
  or using classic tags (object/embed) which the Ruffle polyfill will convert.
- Ensure your web server serves .swf files with a valid MIME type (application/x-shockwave-flash or application/octet-stream).