
import Link from "next/link";

export default async function AnalyticsPage({ params }: { params: Promise<{ formId: string }> }) {
  const { formId } = await params;

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between gap-3 mb-8">
        <h1 className="text-4xl font-bold text-black font-paper">
          Analytics
        </h1>
        <Link
          href={`/forms/${formId}/submissions`}
          className="paper-button px-3 py-2 bg-white text-black border-2 border-black/20 hover:border-black/40 font-bold"
        >
          Responses Page
        </Link>
      </div>

      <div className="paper-card p-6 border-2 border-black/10 bg-white">
        <p className="text-black/70 font-bold">
          Detailed analytics are available on the submissions dashboard tabs.
        </p>
        <div className="mt-4">
          <Link
            href={`/forms/${formId}/submissions`}
            className="inline-flex paper-button px-4 py-2 bg-black text-white border-2 border-black hover:bg-white hover:text-black font-bold"
          >
            Open Responses and Analytics
          </Link>
        </div>
      </div>
    </div>
  );
}