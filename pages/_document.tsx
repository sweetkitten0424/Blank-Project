import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="en" className="font-netflix bg-[#141414]">
      <Head>
        {/* Netflix Sans is not publicly available, so use Inter as a close fallback */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap"
        />
        {/* If you have a licensed Netflix Sans, add it as a @font-face in globals.css */}
        <meta name="theme-color" content="#141414" />
      </Head>
      <body className="bg-[#141414] text-white">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}