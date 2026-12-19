export interface URLResponse {
  original_url: string;
  short_code: string;
  short_url: string;
}

export interface ClickStat {
  date: string;
  clicks: number;
}

export interface BreakdownItem {
  name: string;
  count: number;
}

export interface AnalyticsResponse {
  short_code: string;
  original_url: string;
  created_at: string;
  total_clicks: number;
  timeline: ClickStat[];
  devices: BreakdownItem[];
  browsers: BreakdownItem[];
  referrers: BreakdownItem[];
}
