"use client";

import dayjs from "dayjs";

import {
  Activity,
  CheckCircle2,
  Eye,
  FileText,
  RefreshCw,
} from "lucide-react";

import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

import { useMyAnalytics } from "@/hooks/queries/useAnalytics";

import { cn } from "@/lib/utils";

const activityConfig = {
  published: {
    label: "Published content",
    color: "hsl(var(--primary))",
  },

  answers: {
    label: "Answers",
    theme: {
      light: "#047857",
      dark: "#34d399",
    },
  },

  comments: {
    label: "Comments",
    theme: {
      light: "#b45309",
      dark: "#fbbf24",
    },
  },
} satisfies ChartConfig;

const breakdownConfig = {
  doubts: {
    label: "Doubts",
    color: "#f59e0b",
  },

  discussions: {
    label: "Discussions",
    color: "#3b82f6",
  },

  suggestions: {
    label: "Suggestions",
    color: "#10b981",
  },
} satisfies ChartConfig;

function AnalyticsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading content analytics"
      className="space-y-4"
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index}>
            <CardContent className="space-y-3 p-4 motion-safe:animate-pulse">
              <div className="h-4 w-3/4 rounded bg-muted" />
              <div className="h-8 w-1/2 rounded bg-muted" />
              <div className="h-3 w-2/3 rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="h-72 bg-muted/30 motion-safe:animate-pulse" />

        <Card className="h-72 bg-muted/30 motion-safe:animate-pulse" />
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  description,
  icon: Icon,
  iconClassName,
}: {
  label: string;
  value: number;
  description: string;
  icon: typeof Activity;
  iconClassName?: string;
}) {
  return (
    <Card className="min-w-0 rounded-xl">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-medium leading-relaxed text-muted-foreground sm:text-sm">
            {label}
          </p>

          <div
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
              iconClassName ??
                "bg-primary/10 text-primary",
            )}
          >
            <Icon className="h-4 w-4" />
          </div>
        </div>

        <p className="break-all text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
          {value.toLocaleString()}
        </p>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </CardContent>
    </Card>
  );
}

export default function ContentAnalytics() {
  const query = useMyAnalytics();

  if (query.isPending) {
    return <AnalyticsSkeleton />;
  }

  if (!query.data) {
    return (
      <Card>
        <CardContent className="space-y-3 p-8 text-center">
          <Activity className="mx-auto h-8 w-8 text-muted-foreground" />

          <p className="text-sm text-muted-foreground">
            Unable to load your analytics.
          </p>

          <Button
            variant="outline"
            onClick={() => void query.refetch()}
          >
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { summary, activity } = query.data;

  const publishedContent =
    summary.doubts +
    summary.discussions +
    summary.suggestions;

  const engagementReceived =
    summary.likesReceived +
    summary.upvotesReceived +
    summary.commentsReceived +
    summary.repostsReceived;

  const activityTotals = activity.reduce(
    (total, day) => ({
      published: total.published + day.published,
      answers: total.answers + day.answers,
      comments: total.comments + day.comments,
    }),
    {
      published: 0,
      answers: 0,
      comments: 0,
    },
  );

  const hasActivity =
    activityTotals.published +
      activityTotals.answers +
      activityTotals.comments >
    0;

  const breakdownData = [
    {
      key: "doubts",
      name: "Doubts",
      value: summary.doubts,
      fill: breakdownConfig.doubts.color,
    },
    {
      key: "discussions",
      name: "Discussions",
      value: summary.discussions,
      fill: breakdownConfig.discussions.color,
    },
    {
      key: "suggestions",
      name: "Suggestions",
      value: summary.suggestions,
      fill: breakdownConfig.suggestions.color,
    },
  ];

  const engagementItems = [
    {
      label: "Likes",
      value: summary.likesReceived,
    },
    {
      label: "Upvotes",
      value: summary.upvotesReceived,
    },
    {
      label: "Comments",
      value: summary.commentsReceived,
    },
    {
      label: "Reposts",
      value: summary.repostsReceived,
    },
  ];

  return (
    <section className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            Overview
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            All-time statistics for current content
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
          className="gap-2"
        >
          <RefreshCw
            className={cn(
              "h-3.5 w-3.5",
              query.isFetching &&
                "motion-safe:animate-spin",
            )}
          />

          Refresh
        </Button>
      </div>

      {query.isError && (
        <p
          role="status"
          className="rounded-lg border px-3 py-2 text-xs text-muted-foreground"
        >
          Unable to refresh analytics. Showing the last
          loaded data.
        </p>
      )}

      {/* Summary cards */}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Published content"
          value={publishedContent}
          description="Doubts, discussions and suggestions"
          icon={FileText}
        />

        <StatCard
          label="Content views"
          value={summary.views}
          description="Counted views of your content"
          icon={Eye}
          iconClassName="bg-blue-500/10 text-blue-600 dark:text-blue-400"
        />

        <StatCard
          label="Accepted answers"
          value={summary.acceptedAnswers}
          description={`Of ${summary.answers.toLocaleString()} answers written`}
          icon={CheckCircle2}
          iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        />

        <StatCard
          label="Engagement received"
          value={engagementReceived}
          description="Interactions from other developers"
          icon={Activity}
          iconClassName="bg-amber-500/10 text-amber-600 dark:text-amber-400"
        />
      </div>

      {/* Charts */}

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="min-w-0">
          <CardHeader className="space-y-2 p-5 pb-2">
            <CardTitle className="text-base font-semibold">
              Contribution activity
            </CardTitle>

            <p className="text-xs text-muted-foreground">
              Last 30 days (UTC)
            </p>
          </CardHeader>

          <CardContent className="space-y-3 p-4 pt-2 sm:p-5 sm:pt-2">
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span>
                <strong className="text-foreground">
                  {activityTotals.published}
                </strong>{" "}
                published
              </span>

              <span>
                <strong className="text-foreground">
                  {activityTotals.answers}
                </strong>{" "}
                answers
              </span>

              <span>
                <strong className="text-foreground">
                  {activityTotals.comments}
                </strong>{" "}
                comments
              </span>
            </div>

            {hasActivity ? (
              <ChartContainer
                config={activityConfig}
                className="aspect-auto h-[260px] w-full min-w-0"
                role="region"
                aria-label="Daily contribution activity for the last 30 days"
              >
                <BarChart
                  accessibilityLayer
                  data={activity}
                  margin={{
                    top: 12,
                    right: 8,
                    bottom: 4,
                    left: 0,
                  }}
                >
                  <CartesianGrid vertical={false} />

                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    minTickGap={24}
                    tickFormatter={(value) =>
                      dayjs(String(value)).format("D MMM")
                    }
                  />

                  <YAxis
                    width={30}
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                  />

                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        labelFormatter={(label) =>
                          dayjs(String(label)).format(
                            "D MMM YYYY",
                          )
                        }
                      />
                    }
                  />

                  <ChartLegend
                    content={
                      <ChartLegendContent className="flex-wrap gap-x-4 gap-y-2" />
                    }
                  />

                  <Bar
                    dataKey="published"
                    stackId="activity"
                    fill="var(--color-published)"
                    maxBarSize={15}
                    isAnimationActive={false}
                  />

                  <Bar
                    dataKey="answers"
                    stackId="activity"
                    fill="var(--color-answers)"
                    maxBarSize={15}
                    isAnimationActive={false}
                  />

                  <Bar
                    dataKey="comments"
                    stackId="activity"
                    fill="var(--color-comments)"
                    maxBarSize={15}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ChartContainer>
            ) : (
              <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-center">
                <Activity className="h-9 w-9 text-muted-foreground" />

                <p className="text-sm font-medium">
                  No recent contributions
                </p>

                <p className="max-w-xs text-xs text-muted-foreground">
                  Your activity will appear here when you
                  publish content, answer doubts or comment.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Content distribution */}

        <Card className="min-w-0">
          <CardHeader className="space-y-2 p-5 pb-2">
            <CardTitle className="text-base font-semibold">
              Content breakdown
            </CardTitle>

            <p className="text-xs text-muted-foreground">
              All published content
            </p>
          </CardHeader>

          <CardContent className="space-y-3 p-5 pt-2">
            {publishedContent > 0 ? (
              <ChartContainer
                config={breakdownConfig}
                className="mx-auto aspect-auto h-[180px] w-full max-w-[240px]"
                role="region"
                aria-label="Distribution of doubts, discussions and suggestions"
              >
                <PieChart>
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        hideLabel
                        nameKey="key"
                      />
                    }
                  />

                  <Pie
                    data={breakdownData}
                    dataKey="value"
                    nameKey="key"
                    innerRadius={47}
                    outerRadius={72}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {breakdownData.map((item) => (
                      <Cell
                        key={item.key}
                        fill={item.fill}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
            ) : (
              <div className="flex h-[180px] flex-col items-center justify-center gap-3">
                <FileText className="h-9 w-9 text-muted-foreground" />

                <p className="text-sm text-muted-foreground">
                  No published content yet
                </p>
              </div>
            )}

            <div className="space-y-3">
              {breakdownData.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{
                        backgroundColor: item.fill,
                      }}
                    />

                    <span className="text-muted-foreground">
                      {item.name}
                    </span>
                  </div>

                  <span className="font-semibold tabular-nums">
                    {item.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Engagement details */}

      <Card>
        <CardContent className="p-5">
          <h3 className="mb-4 text-sm font-semibold">
            Engagement breakdown
          </h3>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {engagementItems.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border bg-muted/20 p-3"
              >
                <p className="text-xs text-muted-foreground">
                  {item.label}
                </p>

                <p className="mt-2 text-xl font-semibold tabular-nums">
                  {item.value.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
