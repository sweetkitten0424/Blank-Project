import type { AppProps } from "next/app";
import "../styles/globals.css";
import { Base44Provider } from "base44";
import Layout from "../components/Layout";
import { DataProvider } from "../context/DataContext";

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <Base44Provider>
      <DataProvider>
        <Layout>
          <Component {...pageProps} />
        </Layout>
      </DataProvider>
    </Base44Provider>
  );
}