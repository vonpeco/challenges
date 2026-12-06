import { createLucideIcon } from "lucide-react";

// Custom outline set on Lucide's 24 × 24 grid, using currentColor and
// matching rounded strokes. Original vector paths inspired by the menu reference.
export const FeedIcon = createLucideIcon("YojohanFeed", [
 ["path",{d:"M5 5H2.5A1.5 1.5 0 0 0 1 6.5V20a2 2 0 0 0 2 2h16a3 3 0 0 0 3-3V3a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v17a2 2 0 0 1-2 2",key:"paper"}],
 ["rect",{x:8,y:8,width:5,height:5,rx:.5,key:"photo"}],
 ["path",{d:"M8 5h11m-3 3h3m-3 2.5h3m-3 2.5h3M8 16h11M8 19h11",key:"text"}],
]);
export const ChallengesIcon = createLucideIcon("YojohanChallenges", [
 ["path",{d:"M6 2h12v6c0 4-2.5 6.3-6 6.3S6 12 6 8V2ZM6 4H2v2c0 3 1.8 5 5 5m11-7h4v2c0 3-1.8 5-5 5M12 14.3V18m-2 0h4l1 2h2l1 2H6l1-2h2l1-2Z",key:"cup"}],
]);
export const ScheduleIcon = createLucideIcon("YojohanSchedule", [
 ["rect",{x:2,y:4,width:20,height:18,rx:2,key:"calendar"}],
 ["path",{d:"M7 2v4m10-4v4M2 9h20M9 12.5h1m5 0h1m3 0h.5M5.5 16h1m4 0h1m4 0h1m-11 3.5h1m4 0h1",key:"dates"}],
]);
export const SeasonalIcon = createLucideIcon("YojohanSeasonal", [
 ["path",{d:"M2 13V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v6M7 2v4m10-4v4M2 9h20M10 21h3",key:"calendar"}],
 ["path",{d:"M1 15c5-.8 8 1.5 8 6-4.8.5-7.8-2-8-6ZM4 17.5l6 5",key:"leaf"}],
 ["path",{d:"M15 21c-1.8-1.6-3-3.4-2.7-5.6l3.1 1.2.9-4 2.1 2.7 3.8-1.7-.7 3.8 1.5 1.5-3.4 2.4.4 1.7-3.9-1.5M14 23l4.7-5.7",key:"autumn"}],
]);
export const AskIcon = createLucideIcon("YojohanAsk", [
 ["path",{d:"M3 8v13h18V9M3 9l9 7 9-7M3 21l6-7m12 7-6-7M3 8l3-2V4h7m-7 2 5-4 2 2",key:"envelope"}],
 ["path",{d:"M23 5.5c0 2.5-2.3 4-5.2 4h-1.3l-2.5 2 .3-3.1a3.6 3.6 0 0 1-1.7-2.9C12.6 3 15 1 17.8 1S23 3 23 5.5Z",key:"bubble"}],
 ["path",{d:"M15.7 5.4h.1m2 0h.1m2 0h.1",key:"dots"}],
]);
export const StatisticsIcon = createLucideIcon("YojohanStatistics", [
 ["path",{d:"M1 22h22M3 22v-7h3v7m3 0V10h3v12m3 0v-8h3v8m3 0V7h2v15M3 10l6-6 5 4 8-7m-4 0h4v4",key:"chart"}],
]);
export const HistoryIcon = createLucideIcon("YojohanHistory", [
 ["path",{d:"M21 9a10 10 0 1 0 .5 7M21 3v6h-6M12 5v7l4 4",key:"clock"}],
]);
