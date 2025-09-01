import Link from "next/link";

export default function Home() {
  return (
    <main className="container py-10">
      <h1 className="text-3xl font-semibold mb-6">Inventory Manager</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/items" className="block rounded border p-4 hover:shadow bg-white">
          <div className="text-lg font-medium">Items</div>
          <div className="text-sm text-gray-600">Manage products, scan to add or update</div>
        </Link>
        <Link href="/movements" className="block rounded border p-4 hover:shadow bg-white">
          <div className="text-lg font-medium">Movements</div>
          <div className="text-sm text-gray-600">Stock in/out with scanner</div>
        </Link>
        <Link href="/import-export" className="block rounded border p-4 hover:shadow bg-white">
          <div className="text-lg font-medium">Import / Export</div>
          <div className="text-sm text-gray-600">CSV import and export</div>
        </Link>
        <Link href="/auth/signin" className="block rounded border p-4 hover:shadow bg-white">
          <div className="text-lg font-medium">Sign In</div>
          <div className="text-sm text-gray-600">Admin/Staff access</div>
        </Link>
      </div>
    </main>
  );
}