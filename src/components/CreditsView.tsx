import React, { useState } from 'react';
import {
  IconBrandGithub,
  IconChevronDown,
  IconClock,
  IconCloud,
  IconExternalLink,
  IconFileText,
} from '@tabler/icons-react';

const HOSTING_STACK = [
  {
    name: 'GitHub',
    role: 'Source repository & automatic deploy sync',
    href: 'https://github.com',
    icon: IconBrandGithub,
  },
  {
    name: 'Render',
    role: 'Cloud web service hosting & runtime environment',
    href: 'https://render.com',
    icon: IconCloud,
  },
  {
    name: 'cron-job.org',
    role: 'Scheduled keep-alive pings to /api/keepalive',
    href: 'https://cron-job.org',
    icon: IconClock,
  },
];

const POLICY_SUMMARY = [
  { label: 'Development & Technical Support', value: 'EQNS – Equinox Studios' },
  { label: 'Primary Developer', value: 'Equinox Pixel' },
  { label: 'Project Owner', value: 'KOP Studio – Kingdom of Powers' },
  { label: 'Bot Administration', value: 'KOP Team & Reno' },
  { label: 'Service Cost', value: 'Free of Charge' },
  { label: 'Primary Purpose', value: 'Discord Server Management, Moderation & Security' },
];

export function CreditsView() {
  const [policyOpen, setPolicyOpen] = useState(false);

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
        <div className="min-w-0">
          <p className="text-xs text-[#7c838e]">Developer</p>
          <h3 className="text-lg font-semibold text-[#eceef2] tracking-tight mt-0.5">
            Equinox Pixel
          </h3>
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
                  <div className="w-10 h-10 rounded-xl bg-[#111215] border border-[#2c303a] flex items-center justify-center shrink-0">
                    <Icon size={20} stroke={1.75} className="text-[#eceef2]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#eceef2] truncate">{item.name}</p>
                    <p className="text-xs text-[#7c838e] mt-0.5">{item.role}</p>
                  </div>
                </div>
                <IconExternalLink
                  size={16}
                  stroke={1.75}
                  className="text-[#6d737c] group-hover:text-[#eceef2] transition-colors shrink-0"
                />
              </a>
            );
          })}
        </div>
      </section>

      {/* Terms & Policy Dropdown */}
      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] overflow-hidden">
        <button
          type="button"
          onClick={() => setPolicyOpen((open) => !open)}
          aria-expanded={policyOpen}
          className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#1a1d23] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#111215] border border-[#2c303a] flex items-center justify-center shrink-0">
              <IconFileText size={18} stroke={1.75} className="text-[#c5cad3]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#eceef2]">Terms &amp; Policy</h3>
              <p className="text-xs text-[#7c838e] mt-0.5">
                Bot ownership, development, and hosting statement by Equinox Studio.
              </p>
            </div>
          </div>
          <IconChevronDown
            size={18}
            stroke={1.75}
            className={`text-[#949ba4] shrink-0 transition-transform duration-200 ${
              policyOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {policyOpen && (
          <div className="px-6 pb-6 pt-5 border-t border-[#25282f] space-y-5 text-sm text-[#c5cad3] leading-relaxed">
            <h4 className="text-base font-semibold text-[#eceef2] tracking-tight">
              Policy &amp; Service – Bot Ownership, Development &amp; Hosting
            </h4>

            <div className="space-y-2">
              <h5 className="text-sm font-semibold text-[#eceef2]">
                1. Development &amp; Technical Credits
              </h5>
              <p>
                This Discord Bot, along with its Dashboard and associated functionalities, has been
                designed and developed by <strong className="text-[#eceef2]">EQNS (Equinox Studios)</strong>,
                with <strong className="text-[#eceef2]">Equinox Pixel</strong> serving as its primary
                developer.
              </p>
              <p>
                EQNS is responsible for the bot&apos;s development, dashboard, technical
                implementation, and related functionalities.
              </p>
            </div>

            <div className="space-y-2">
              <h5 className="text-sm font-semibold text-[#eceef2]">
                2. Ownership &amp; Administration
              </h5>
              <p>
                Although the bot and its Dashboard are developed by the EQNS team,{' '}
                <strong className="text-[#eceef2]">
                  the project is not owned by EQNS or Equinox Pixel.
                </strong>
              </p>
              <p>
                The bot is exclusively owned and administered by{' '}
                <strong className="text-[#eceef2]">KOP Studio (Kingdom of Powers)</strong> and its
                designated representatives, including{' '}
                <strong className="text-[#eceef2]">Reno</strong>.
              </p>
              <p>
                KOP Studio retains ownership and administrative authority over the bot and its
                intended use within its Discord community.
              </p>
            </div>

            <div className="space-y-2">
              <h5 className="text-sm font-semibold text-[#eceef2]">
                3. Purpose &amp; Intended Use
              </h5>
              <p>
                This bot has been developed specifically for the{' '}
                <strong className="text-[#eceef2]">Kingdom of Powers (KOP) Discord Server</strong>.
              </p>
              <p>
                Its primary purpose is to support the server&apos;s management, moderation,
                administration, and security. Its features are intended to help the KOP team
                maintain a safer, more organized, and better-managed Discord community.
              </p>
            </div>

            <div className="space-y-2">
              <h5 className="text-sm font-semibold text-[#eceef2]">
                4. Free Development &amp; Service
              </h5>
              <p>
                The bot and its associated Dashboard have been provided to the{' '}
                <strong className="text-[#eceef2]">KOP team completely free of charge</strong>.
              </p>
              <p>
                No development or service fee is being charged to KOP Studio for providing this bot.
              </p>
              <p>
                Additionally, the EQNS infrastructure and hosting services used to operate the bot
                are provided through free, secured services. EQNS supports the project&apos;s
                technical operation without charging KOP Studio for these services.
              </p>
            </div>

            <div className="space-y-2">
              <h5 className="text-sm font-semibold text-[#eceef2]">
                5. Hosting &amp; Infrastructure
              </h5>
              <p>
                Although the bot and its Dashboard operate through the infrastructure and services
                of <strong className="text-[#eceef2]">Equinox Studios</strong>, this does not
                establish ownership of the bot by EQNS.
              </p>
              <p>
                EQNS acts solely as the development and technical service provider, responsible for
                the infrastructure supporting the project&apos;s operation.
              </p>
              <p>
                The bot&apos;s ownership and administration remain with KOP Studio and its
                designated owners.
              </p>
            </div>

            <div className="space-y-2">
              <h5 className="text-sm font-semibold text-[#eceef2]">
                6. Third-Party Independence
              </h5>
              <p>
                This bot is an independently developed project and is not owned, operated, or
                managed by any unrelated third-party Discord bot service or platform.
              </p>
              <p>
                Its development, hosting, and administration arrangements are separate from external
                third-party bot providers.
              </p>
            </div>

            <div className="pt-4 border-t border-[#25282f] space-y-2">
              {POLICY_SUMMARY.map((item) => (
                <div key={item.label} className="flex flex-col sm:flex-row sm:gap-2 text-xs">
                  <span className="font-semibold text-[#eceef2] shrink-0">{item.label}:</span>
                  <span className="text-[#c5cad3]">{item.value}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 space-y-1">
              <p className="text-sm italic text-[#eceef2]">
                EQNS develops and supports the technology. KOP Studio owns and manages the project.
              </p>
              <p className="text-xs text-[#7c838e]">Written by Equinox Studio</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
