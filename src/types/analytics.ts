export interface TimeAnalytics {
  submissionsByHour: Record<number, number>;
  submissionsByDayOfWeek: Record<number, number>;
  peakHour: number | null;
  peakDayOfWeek: number | null;
  avgTimeBetweenSubmissions: number; // in seconds
  last7DaysCount: number;
  last30DaysCount: number;
  weeklyGrowth: number; // percentage
  trendDirection: 'growing' | 'stable' | 'declining';
}

export interface FieldAnalytics {
  label: string;
  type: string;
  totalResponses: number;
  completionRate: number;
  emptyResponses: number;
  
  // Text/Textarea/Email fields
  avgLength?: number;
  avgWordCount?: number;
  minLength?: number;
  maxLength?: number;
  
  // Number fields
  min?: number;
  max?: number;
  avg?: number;
  median?: number;
  
  // Choice fields (select, radio, checkbox)
  distribution?: Record<string, number>;
  mostPopular?: string;
  leastPopular?: string;
  
  // Date fields
  earliestDate?: string;
  latestDate?: string;
  monthDistribution?: Record<string, number>;
  
  // File fields
  totalFiles?: number;
  fileTypes?: Record<string, number>;
  totalSize?: number;
  avgFileSize?: number;
}

export interface EngagementMetrics {
  overallCompletionRate: number;
  responseVelocity: number; // submissions per hour
  totalFields: number;
  requiredFields: number;
  blockedAttempts?: number;
}

export interface CompletionTimeMetrics {
  averageMinutes: number | null;
  minMinutes: number | null;
  maxMinutes: number | null;
  responsesWithTime: number;
}

export interface ResponseDurationMetrics {
  averageSeconds: number | null;
  minSeconds: number | null;
  maxSeconds: number | null;
  responsesWithDuration: number;
}

export interface QuizAnalytics {
  averageScore: number;
  medianScore: number;
  passRate: number;
  topScore: number;
  lowScore: number;
  scoreDistribution: Record<string, number>;
}

export interface EnhancedAnalytics {
  // Basic metrics
  totalSubmissions: number;
  submissionsByDate: Record<string, number>;
  avgPerDay: number;
  firstSubmission: string | null;
  lastSubmission: string | null;
  
  // Time-based analytics
  timeAnalytics: TimeAnalytics;
  
  // Field analytics
  fieldStats: Record<string, FieldAnalytics>;
  
  // Engagement metrics
  engagementMetrics: EngagementMetrics;

  // Completion-time metrics
  completionTimeMetrics?: CompletionTimeMetrics;

  // Auto measured response duration metrics
  responseDurationMetrics?: ResponseDurationMetrics;

  // Quiz analytics
  quizAnalytics?: QuizAnalytics;
}








