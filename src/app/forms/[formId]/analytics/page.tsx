"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AnalyticsCard } from "@/components/analytics/AnalyticsCard";
import { TimeSeriesChart } from "@/components/analytics/TimeSeriesChart";
import { BarChart } from "@/components/analytics/BarChart";
import { FieldAnalyticsCard } from "@/components/analytics/FieldAnalyticsCard";
import { Spinner } from "@/components/ui/Spinner";
import { EnhancedAnalytics } from "@/types/analytics";

export default function AnalyticsPage({ params }: { params: Promise<{ formId: string }> }) {
  const { status } = useSession();
  const router = useRouter();

  const [formId, setFormId] = useState<string>("");
  const [analytics, setAnalytics] = useState<EnhancedAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "fields" | "insights">("overview");

  useEffect(() => {
    params.then((p) => setFormId(p.formId));
  }, [params]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    }
  }, [status, router]);

  useEffect(() => {
    async function fetchAnalytics() {
      if (!formId || status !== "authenticated") return;

      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/forms/${formId}/analytics`);
        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.error || "Failed to load analytics");
        }

        const data = (await response.json()) as EnhancedAnalytics;
        setAnalytics(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load analytics");
      } finally {
        setLoading(false);
      }
    }

    fetchAnalytics();
  }, [formId, status]);

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper paper-texture font-paper">
        <div className="flex items-center gap-3 text-black/60">
          <Spinner size="lg" variant="primary" />
          <span className="font-bold">Loading analytics...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between gap-3 mb-8">
        <h1 className="text-4xl font-bold text-black font-paper">Analytics</h1>
        <div className="flex items-center gap-2">
          <Link
            href={`/forms/${formId}/submissions`}
            className="paper-button px-3 py-2 bg-white text-black border-2 border-black/20 hover:border-black/40 font-bold"
          >
            Responses Page
          </Link>
        </div>
      </div>

      {error ? (
        <div className="paper-card p-6 border-2 border-red-300 bg-red-50 text-red-700 font-bold">
          {error}
        </div>
      ) : analytics ? (
        <>
          <div className="mb-6 flex justify-center">
            <div className="flex gap-2 overflow-x-auto scrollbar-hidden pb-1">
              <button
                onClick={() => setActiveTab("overview")}
                className={`px-4 py-2 font-bold transition-all whitespace-nowrap text-sm rounded-lg border-2 ${activeTab === "overview"
                  ? "bg-black text-white border-black"
                  : "bg-white text-black border-black/10 hover:border-black/30"
                  }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab("fields")}
                className={`px-4 py-2 font-bold transition-all whitespace-nowrap text-sm rounded-lg border-2 ${activeTab === "fields"
                  ? "bg-black text-white border-black"
                  : "bg-white text-black border-black/10 hover:border-black/30"
                  }`}
              >
                Field Analytics
              </button>
              <button
                onClick={() => setActiveTab("insights")}
                className={`px-4 py-2 font-bold transition-all whitespace-nowrap text-sm rounded-lg border-2 ${activeTab === "insights"
                  ? "bg-black text-white border-black"
                  : "bg-white text-black border-black/10 hover:border-black/30"
                  }`}
              >
                Time Insights
              </button>
            </div>
          </div>

          {activeTab === "overview" && (
            <div className="space-y-8">
              {analytics.quizAnalytics && (
                <div className="space-y-6">
                  <h3 className="text-lg font-bold font-paper text-black">Quiz Performance</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <AnalyticsCard title="Average Score" value={`${analytics.quizAnalytics.averageScore}%`} subtitle={`Median: ${analytics.quizAnalytics.medianScore}%`} />
                    <AnalyticsCard title="Pass Rate" value={`${analytics.quizAnalytics.passRate}%`} subtitle="Students passed" />
                    <AnalyticsCard title="Highest Score" value={`${analytics.quizAnalytics.topScore}%`} subtitle={`Lowest: ${analytics.quizAnalytics.lowScore}%`} />
                    <AnalyticsCard title="Scored Responses" value={analytics.totalSubmissions} subtitle="All evaluated responses" />
                  </div>
                  <BarChart
                    title="Score Distribution"
                    data={analytics.quizAnalytics.scoreDistribution}
                    color="#000000"
                    height={300}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                <AnalyticsCard title="Total Responses" value={analytics.totalSubmissions} subtitle="All submissions" />
                <AnalyticsCard title="Avg per Day" value={analytics.avgPerDay} subtitle={`Last 7 days: ${analytics.timeAnalytics.last7DaysCount}`} />
                <AnalyticsCard title="Completion Rate" value={`${Math.round(analytics.engagementMetrics.overallCompletionRate)}%`} subtitle="Required fields filled" />
                <AnalyticsCard
                  title="Weekly Growth"
                  value={`${analytics.timeAnalytics.weeklyGrowth}%`}
                  trend={{
                    value: analytics.timeAnalytics.weeklyGrowth,
                    direction:
                      analytics.timeAnalytics.weeklyGrowth > 0
                        ? "up"
                        : analytics.timeAnalytics.weeklyGrowth < 0
                          ? "down"
                          : "neutral",
                  }}
                  subtitle={`Trend: ${analytics.timeAnalytics.trendDirection}`}
                />
                <AnalyticsCard
                  title="Avg Completion Time"
                  value={
                    analytics.completionTimeMetrics?.averageMinutes !== null &&
                    analytics.completionTimeMetrics?.averageMinutes !== undefined
                      ? `${analytics.completionTimeMetrics.averageMinutes} min`
                      : "N/A"
                  }
                  subtitle={`Based on ${analytics.completionTimeMetrics?.responsesWithTime ?? 0} responses`}
                />
                <AnalyticsCard
                  title="Completion Time Range"
                  value={
                    analytics.completionTimeMetrics?.minMinutes !== null &&
                    analytics.completionTimeMetrics?.maxMinutes !== null &&
                    analytics.completionTimeMetrics?.minMinutes !== undefined &&
                    analytics.completionTimeMetrics?.maxMinutes !== undefined
                      ? `${analytics.completionTimeMetrics.minMinutes} - ${analytics.completionTimeMetrics.maxMinutes} min`
                      : "N/A"
                  }
                  subtitle={`Blocked attempts: ${analytics.engagementMetrics.blockedAttempts ?? 0}`}
                />
                <AnalyticsCard
                  title="Avg Actual Fill Time"
                  value={
                    analytics.responseDurationMetrics?.averageSeconds !== null &&
                    analytics.responseDurationMetrics?.averageSeconds !== undefined
                      ? `${Math.round(analytics.responseDurationMetrics.averageSeconds / 60)} min`
                      : "N/A"
                  }
                  subtitle={`Measured from open to submit (${analytics.responseDurationMetrics?.responsesWithDuration ?? 0} responses)`}
                />
              </div>

              <TimeSeriesChart
                title="Submissions Over Time"
                data={analytics.submissionsByDate}
                color="#000000"
                height={260}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <BarChart
                  title="Submissions by Hour"
                  data={analytics.timeAnalytics.submissionsByHour}
                  color="#111111"
                  height={320}
                />
                <BarChart
                  title="Submissions by Weekday"
                  data={analytics.timeAnalytics.submissionsByDayOfWeek}
                  labels={{
                    0: "Sunday",
                    1: "Monday",
                    2: "Tuesday",
                    3: "Wednesday",
                    4: "Thursday",
                    5: "Friday",
                    6: "Saturday",
                  }}
                  color="#4b5563"
                  height={320}
                />
              </div>
            </div>
          )}

          {activeTab === "fields" && (
            <div className="space-y-6">
              <div className="text-sm font-bold font-paper text-black/60">
                Detailed analytics for each field in your form
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {Object.entries(analytics.fieldStats).map(([fieldId, fieldAnalytics]) => (
                  <FieldAnalyticsCard
                    key={fieldId}
                    fieldId={fieldId}
                    analytics={fieldAnalytics}
                    totalSubmissions={analytics.totalSubmissions}
                  />
                ))}
              </div>
            </div>
          )}

          {activeTab === "insights" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <BarChart
                  title="Submissions by Hour of Day"
                  data={analytics.timeAnalytics.submissionsByHour}
                  labels={{
                    0: "12 AM", 1: "1 AM", 2: "2 AM", 3: "3 AM", 4: "4 AM", 5: "5 AM",
                    6: "6 AM", 7: "7 AM", 8: "8 AM", 9: "9 AM", 10: "10 AM", 11: "11 AM",
                    12: "12 PM", 13: "1 PM", 14: "2 PM", 15: "3 PM", 16: "4 PM", 17: "5 PM",
                    18: "6 PM", 19: "7 PM", 20: "8 PM", 21: "9 PM", 22: "10 PM", 23: "11 PM",
                  }}
                  color="#000000"
                  height={350}
                />

                <BarChart
                  title="Submissions by Day of Week"
                  data={analytics.timeAnalytics.submissionsByDayOfWeek}
                  labels={{
                    0: "Sunday",
                    1: "Monday",
                    2: "Tuesday",
                    3: "Wednesday",
                    4: "Thursday",
                    5: "Friday",
                    6: "Saturday",
                  }}
                  color="#4b5563"
                  height={350}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <AnalyticsCard
                  title="Peak Hour"
                  value={
                    analytics.timeAnalytics.peakHour !== null
                      ? analytics.timeAnalytics.peakHour === 0
                        ? "12 AM"
                        : analytics.timeAnalytics.peakHour < 12
                          ? `${analytics.timeAnalytics.peakHour} AM`
                          : analytics.timeAnalytics.peakHour === 12
                            ? "12 PM"
                            : `${analytics.timeAnalytics.peakHour - 12} PM`
                      : "N/A"
                  }
                  subtitle="Most submissions received"
                />
                <AnalyticsCard
                  title="Peak Day"
                  value={
                    analytics.timeAnalytics.peakDayOfWeek !== null
                      ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][analytics.timeAnalytics.peakDayOfWeek]
                      : "N/A"
                  }
                  subtitle="Most active day"
                />
                <AnalyticsCard
                  title="Avg Time Between"
                  value={
                    analytics.timeAnalytics.avgTimeBetweenSubmissions < 3600
                      ? `${Math.round(analytics.timeAnalytics.avgTimeBetweenSubmissions / 60)} min`
                      : `${(analytics.timeAnalytics.avgTimeBetweenSubmissions / 3600).toFixed(1)} hrs`
                  }
                  subtitle="Between submissions"
                />
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="paper-card p-6 border-2 border-black/10 bg-white text-black/70 font-bold">
          No analytics data available yet.
        </div>
      )}
    </div>
  );
}