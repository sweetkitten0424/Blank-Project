export default function PricingPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl font-bold">Pricing</h1>
      <p className="mt-2 text-muted-foreground max-w-2xl">
        Start free. Upgrade for school/district features when ready.
      </p>

      <div className="mt-10 grid md:grid-cols-3 gap-6">
        {[
          { name: "Free", price: "$0", features: ["Core curriculum", "Student/Teacher accounts", "Basic reports"] },
          { name: "School", price: "Contact", features: ["Rostering & SSO", "Admin analytics", "Priority support"] },
          { name: "District", price: "Contact", features: ["Data exports", "SIS integrations", "Compliance & SLAs"] },
        ].map((t) => (
          <div key={t.name} className="p-6 rounded-xl border bg-white">
            <div className="font-semibold text-lg">{t.name}</div>
            <div className="text-3xl font-bold mt-2">{t.price}</div>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              {t.features.map((f) => <li key={f}>• {f}</li>)}
            </ul>
            <button className="mt-6 w-full px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700">Get started</button>
          </div>
        ))}
      </div>
    </div>
  );
}