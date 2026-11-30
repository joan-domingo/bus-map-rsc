This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Comparing stop views

The home and line maps default to the departures sheet. The **Vista clàssica**
toggle switches to a Mapbox card anchored to the selected stop, with only live
arrivals. The browser remembers the choice across pages and visits.

In GA4, use `stop_view` (`sheet` or `classic`) to break down these events:

- `bus_stop_view_open`: once per stop-view opening, including when switching
  views with a stop already selected.
- `bus_stop_live_arrivals_shown`: once per opening when live arrivals are
  rendered. Compare this count against openings.
- `bus_stop_view_feedback`: an optional yes/no (`useful`) answer after arrivals
  load, even if none are available. Each browser can answer once per view.
  Compare yes rates and response counts together.
- `bus_stop_view_switch`: the newly selected view.

### Set up GA4 before launch

1. In the production GA4 property, open **Admin → Data display → Custom
   definitions → Create custom dimension**.
2. Create two dimensions with scope **Event**: **Stop view** with event
   parameter `stop_view`, and **Useful** with event parameter `useful`.
3. After deploying, try both views on the deployed site and confirm the events
   arrive in **Reports → Realtime**. GA4 is disabled on localhost. Allow
   24–48 hours for the custom dimensions to appear in reports. Register them
   before collecting data: they do not populate retroactively.

### Extract results

1. In **Explore → Free form**, set the date range to the test period. Import
   **Event name**, **Stop view**, **Useful**, and **Device category** as
   dimensions and **Event count** as the metric.
2. **Survey results:** filter **Event name** to exactly
   `bus_stop_view_feedback`. Put **Stop view** in **Rows**, **Useful** in
   **Columns**, and **Event count** in **Values**. For each view, report the
   number of answers (`yes + no`) and the yes rate (`yes / (yes + no)`).
3. **Live-arrival rate:** create a second tab without **Useful**. Filter
   **Event name** with the regex
   `^bus_stop_(view_open|live_arrivals_shown)$`. Put **Stop view** in **Rows**,
   **Event name** in **Columns**, and **Event count** in **Values**. Divide
   `bus_stop_live_arrivals_shown` by `bus_stop_view_open` separately for each
   view. These are counts of stop openings, not unique riders.
4. For the mobile comparison, add **Device category** exactly matching
   `mobile` as a filter in both tabs. Remove that filter for the overall
   comparison. Use **Export data → CSV** in each tab to save the counts.

Riders choose their view and feedback is optional, so this is an opt-in
comparison, not a randomized A/B test. Report the sample sizes alongside the
rates; a higher yes rate does not by itself prove a view is better.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
