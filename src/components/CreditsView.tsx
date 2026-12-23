import React from 'react';
import { ExternalLink } from 'lucide-react';

function EquinoxPixelMark() {
  return (
    <svg
      viewBox="0 0 40 40"
      className="w-6 h-6 text-[#eceef2]"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="14" stroke="currentColor" strokeWidth="2" opacity="0.35" />
      <path
        d="M20 6a14 14 0 0 1 0 28 10 10 0 0 0 0-28Z"
        fill="currentColor"
      />
      <rect x="8" y="18" width="4" height="4" fill="currentColor" opacity="0.85" />
      <rect x="13" y="18" width="3" height="3" fill="currentColor" opacity="0.55" />
      <rect x="8" y="13" width="3" height="3" fill="currentColor" opacity="0.45" />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-6 h-6 text-[#eceef2]"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.69-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11.03 11.03 0 0 1 5.78 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function RenderMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-6 h-6 text-[#eceef2]"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M18.263.007c-3.121-.147-5.744 2.109-6.192 5.082-.018.138-.045.272-.067.405-.696 3.703-3.936 6.507-7.827 6.507-1.388 0-2.691-.356-3.825-.979a.2024.2024 0 0 0-.302.178V24H12v-8.999c0-1.656 1.338-3 2.987-3h2.988c3.382 0 6.103-2.817 5.97-6.244-.12-3.084-2.61-5.603-5.682-5.75Z" />
    </svg>
  );
}

function CronJobMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-6 h-6 text-[#eceef2]"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="13" r="8" stroke="currentColor" strokeWidth="2" />
      <path d="M12 9v4l2.8 1.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.5 2.5h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 2.5V5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M18.2 6.8l1.6-1.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const HOSTING_STACK = [
  {
    name: 'GitHub',
    role: 'Source repository & automatic deploy sync',
    href: 'https://github.com',
    icon: GitHubMark,
  },
  {
    name: 'Render',
    role: 'Cloud web service hosting & runtime environment',
    href: 'https://render.com',
    icon: RenderMark,
  },
  {
    name: 'cron-job.org',
    role: 'Scheduled keep-alive pings to /api/keepalive',
    href: 'https://cron-job.org',
    icon: CronJobMark,
  },
];

export function CreditsView() {
  return (
    <div className="space-y-6 pb-20 max-w-4xl">
      <header className="space-y-1">
        <h2 className="text-xl font-semibold text-[#eceef2] tracking-tight">Credits</h2>
        <p className="text-sm text-[#949ba4]">
          Developer attribution and the services keeping this bot running.
        </p>
      </header>

      {/* Developer Credit */}
      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] p-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#111215] border border-[#2c303a] flex items-center justify-center shrink-0">
            <EquinoxPixelMark />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#7c838e]">Developer</p>
            <h3 className="text-lg font-semibold text-[#eceef2] tracking-tight mt-0.5">
              Equinox Pixel
            </h3>
          </div>
        </div>
      </section>

      {/* Hosted With */}
      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#25282f]">
          <h3 className="text-sm font-semibold text-[#eceef2]">Hosted with</h3>
          <p className="text-xs text-[#7c838e] mt-0.5">
            Infrastructure and automation stack powering deployments and uptime.
          </p>
        </div>

        <div className="divide-y divide-[#25282f]">
          {HOSTING_STACK.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.name}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#1a1d23] transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#111215] border border-[#2c303a] flex items-center justify-center shrink-0">
                    <Icon />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#eceef2] truncate">{item.name}</p>
                    <p className="text-xs text-[#7c838e] mt-0.5">{item.role}</p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-[#6d737c] group-hover:text-[#eceef2] transition-colors shrink-0" />
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
