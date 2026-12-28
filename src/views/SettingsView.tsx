import { ArrowUpRight, Monitor, Moon, Sun } from 'lucide-react';
import { cloudCallUrl, cloudNudgesOff, setCloudNudgesOff } from '../lib/cloudNudge';
import { useEffect, useState } from 'react';
import {
  AgentKind,
  CliStatus,
  DEFAULT_STACK,
  MvpfyState,
  RELEASES_URL,
  macInstallerUrl,
} from '../../shared/types';
import { UpdateState } from '../hooks/useProjectController';
import { CLI_HELP, cliRequired, installHintFor } from '../lib/cliCheck';
import { useSettingsController } from '../hooks/useSettingsController';

interface Props {
  version: string;
  state: MvpfyState;
  cliStatuses: CliStatus[];
  onRefreshClis: () => void;
  updateState: UpdateState;
  /** Which card to scroll into view on open — set by the connect nudge. */
  focus?: 'feature1' | null;
}

export const FEATURE1_CARD_ID = 'settings-feature1';

export default function SettingsView({
  version,
  state,
  cliStatuses,
  onRefreshClis,
  updateState,
  focus = null,
}: Props) {
  const {
    login,
    checking,
    update,
    updateLine,
    gh,
    toolRun,
    toolLog,
    lastInstallLog,
    plans,
    hasTunnel,
    planFor,
    brewPlan,
    models,
    signIn,
    install,
    missingTools,
    installableNow,
    needOwnWindow,
    agentPresent,
    signInStreams,
    signInAll,
    installAll,
    askAgentToInstall,
    checkForUpdates,
    openExternal,
    installUpdate,
  } = useSettingsController(state, cliStatuses, onRefreshClis, updateState);

  useEffect(() => {
    if (focus !== 'feature1') return;
    document.getElementById(FEATURE1_CARD_ID)?.scrollIntoView({ block: 'start' });
  }, [focus]);

  return (
    <div className="mx-auto w-full max-w-[660px] px-6 pb-16 pt-9">
      <h1 className="mb-7 text-[22px] font-semibold tracking-[-0.02em]">Settings</h1>

      <div className="mb-3 flex items-center justify-between">
        <span className="section-label">Required tools</span>
        <div className="flex items-center gap-3">
          {installableNow.length === 0 && signInStreams.length > 1 && (
            <button
              onClick={signInAll}
              disabled={toolRun !== null}
              title={'Signs in to each in turn — finish one and the next starts'}
              className="btn-primary h-6 px-2.5 text-[11.5px] disabled:opacity-50"
            >
              {toolRun?.tool === 'all' ? 'Signing in…' : `Sign in to all (${signInStreams.length})`}
            </button>
          )}
          {installableNow.length > 0 && (
            <button
              onClick={installAll}
              disabled={toolRun !== null}
              title={installableNow.map((t) => planFor(t)?.command).join('\n')}
              className="btn-primary h-6 px-2.5 text-[11.5px] disabled:opacity-50"
            >
              {toolRun?.tool === 'all' ? 'Installing…' : `Install all (${installableNow.length})`}
            </button>
          )}
          <button onClick={onRefreshClis} className="text-xs link">
            Re-check
          </button>
        </div>
      </div>
      <section className="card mb-7 flex flex-col gap-3 px-[18px] py-4">
        {cliStatuses.map((cli) => {
          const help = CLI_HELP[cli.name];
          const required = cliRequired(cli.name, state.settings.defaultAgent);
          const needsLogin = cli.found && cli.authenticated === false;
          const busy = toolRun?.tool === cli.name;
          const plan = planFor(cli.name);
          return (
            <div key={cli.name} className="flex items-center gap-3">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  !cli.found
                    ? required
                      ? 'bg-danger'
                      : 'bg-dot-idle'
                    : needsLogin
                      ? required
                        ? 'bg-warn-text'
                        : 'bg-dot-idle'
                      : 'bg-go'
                }`}
              />
              <span className="w-[150px] shrink-0 whitespace-nowrap text-[13px] font-medium">
                {help.label}
                {!required && (
                  <span className="ml-1.5 text-[11px] font-normal text-faint">optional</span>
                )}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-muted">
                {cli.found ? cli.path : installHintFor(cli.name)}
              </span>
              {cli.found &&
                help.authVia &&
                !cliStatuses.find((s) => s.name === help.authVia)?.authenticated && (
                  <span className="shrink-0 text-[11.5px] text-warn-text">
                    needs the {CLI_HELP[help.authVia].label} sign-in to push
                  </span>
                )}
              {needsLogin && help.inAppLogin && (
                <button
                  onClick={() => signIn(cli.name)}
                  disabled={toolRun !== null}
                  className="btn-primary h-6 px-2.5 text-[11.5px] disabled:opacity-50"
                >
                  {busy ? 'Waiting…' : help.loginInTerminal ? 'Sign in…' : 'Sign in'}
                </button>
              )}
              {needsLogin && !help.inAppLogin && help.authFix && (
                <span className="text-[11.5px] text-warn-text">
                  run <code className="font-mono">{help.authFix}</code> in Terminal
                </span>
              )}
              {!cli.found && plan?.available && (
                <button
                  onClick={() => install(cli.name)}
                  disabled={toolRun !== null}
                  title={`${plan.command}\n\n${plan.note}`}
                  className="btn-primary h-6 shrink-0 px-2.5 text-[11.5px] disabled:opacity-50"
                >
                  {busy ? 'Installing…' : plan.mode === 'terminal' ? 'Install…' : 'Install'}
                </button>
              )}
              {!cli.found && !plan?.available && (
                <>
                  {plan && (
                    <span className="shrink-0 text-[11.5px] text-warn-text">{plan.note}</span>
                  )}
                  <button
                    onClick={() => openExternal(help.installUrl)}
                    className="link shrink-0 text-[11.5px]"
                  >
                    Install
                    <ArrowUpRight
                      size={12}
                      strokeWidth={1.8}
                      className="ml-0.5 inline-block align-[-1px]"
                      aria-hidden
                    />
                  </button>
                </>
              )}
            </div>
          );
        })}
        {/* What Install all could not do, and what can still be done about it.
            Only after an attempt: offering to rescue an install nobody has
            tried yet is noise. */}
        {!toolRun && missingTools.length > 0 && lastInstallLog !== '' && (
          <div className="flex flex-col gap-2 rounded-lg border border-warn-border bg-warn-bg px-3.5 py-3">
            <span className="text-[12.5px] text-warn-text">
              Still missing after that: <strong>{missingTools.join(', ')}</strong>.
            </span>
            {needOwnWindow.length > 0 && (
              <span className="text-[11.5px] text-warn-text">
                {needOwnWindow.map((t) => planFor(t)?.label).join(' and ')} must be installed from
                its own window — it asks for a password mvpfy cannot answer.
              </span>
            )}
            {agentPresent ? (
              <div className="flex items-center gap-2.5">
                <button
                  onClick={askAgentToInstall}
                  className="btn-primary h-6 px-2.5 text-[11.5px]"
                >
                  Let the agent sort it out
                </button>
                <span className="text-[11.5px] text-warn-text">
                  It gets the output above and installs what it can. It will not run anything
                  needing a password — it would hang where you cannot see it — and it does not sign
                  you in to anything: that needs your browser and your password, and is yours to do.
                </span>
              </div>
            ) : (
              <span className="text-[11.5px] text-warn-text">
                Install Claude Code or Codex first and the agent can finish the rest itself.
              </span>
            )}
          </div>
        )}

        {/* Sharing is the only thing that wants this, so it sits apart from the
            checklist rather than in it: a tool nobody needs showing as missing
            is how a working setup comes to look broken. */}
        {(() => {
          const plan = planFor('cloudflared');
          const busy = toolRun?.tool === 'cloudflared';
          return (
            <div className="flex items-center gap-3 border-t border-line-subtle pt-3">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  hasTunnel ? 'bg-go' : 'bg-dot-idle'
                }`}
              />
              <span className="w-24 text-[13px] font-medium">
                Sharing
                <span className="ml-1 text-[10px] text-faint">optional</span>
              </span>
              <span className="min-w-0 flex-1 text-[11.5px] text-muted">
                {hasTunnel
                  ? 'Cloudflare Tunnel is installed — Share is available on a running app.'
                  : 'Cloudflare Tunnel puts a running app on a temporary public link. No account needed.'}
              </span>
              {!hasTunnel && plan?.available && (
                <button
                  onClick={() => install('cloudflared')}
                  disabled={toolRun !== null}
                  title={`${plan.command}\n\n${plan.note}`}
                  className="btn-primary h-6 shrink-0 px-2.5 text-[11.5px] disabled:opacity-50"
                >
                  {busy ? 'Installing…' : 'Install'}
                </button>
              )}
              {!hasTunnel && !plan?.available && (
                <span className="shrink-0 text-[11.5px] text-warn-text">
                  {plan?.note ?? 'no installer on this platform'}
                </span>
              )}
            </div>
          );
        })()}

        {/* Running a phone or desktop app is the one thing mvpfy cannot do in a
            container, so it asks the agent to do it on this machine — and that
            needs whatever this machine runs phones with. Shown together,
            each saying what it costs, because "install mobile support" would
            hide a 10 GB download inside a word. */}
        <div className="border-t border-line-subtle pt-3">
          <div className="mb-2 flex items-baseline gap-2">
            <span className="text-[13px] font-medium">Phone apps</span>
            <span className="text-[10px] text-faint">optional</span>
            <span className="min-w-0 flex-1 text-[11.5px] text-muted">
              Only if your product has one. mvpfy can run it on a simulator, a phone you plug in, or
              your own phone over the network — the last needs nothing installed.
            </span>
          </div>
          <div className="grid gap-2 pl-3">
            {(['adb', 'android-studio', 'xcode'] as const).map((tool) => {
              const plan = planFor(tool);
              if (!plan) return null;
              const busy = toolRun?.tool === tool;
              return (
                <div key={tool} className="flex items-center gap-3">
                  <span className="w-[108px] shrink-0 text-[12px] text-body">{plan.label}</span>
                  <span className="min-w-0 flex-1 text-[11px] leading-snug text-muted">
                    {plan.note}
                  </span>
                  {plan.available ? (
                    <button
                      onClick={() => install(tool)}
                      disabled={toolRun !== null}
                      title={plan.command}
                      className="btn-secondary h-6 shrink-0 px-2.5 text-[11.5px] disabled:opacity-50"
                    >
                      {busy
                        ? 'Installing…'
                        : plan.mode === 'terminal'
                          ? 'Open installer'
                          : 'Install'}
                    </button>
                  ) : (
                    <span className="shrink-0 text-[11px] text-warn-text">{plan.note}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Homebrew is not a tool mvpfy uses — it is how three of the others
            get installed, so it only appears while it is the thing in the way. */}
        {brewPlan?.available && (
          <div className="flex items-center gap-3 border-t border-line-subtle pt-3">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warn-text" />
            <span className="w-24 text-[13px] font-medium">Homebrew</span>
            <span className="min-w-0 flex-1 text-[11.5px] text-muted">
              Needed to install the GitHub CLI, Docker and Node.
            </span>
            <button
              onClick={() => install('brew')}
              disabled={toolRun !== null}
              title={brewPlan.command}
              className="btn-primary h-6 shrink-0 px-2.5 text-[11.5px] disabled:opacity-50"
            >
              {toolRun?.tool === 'brew' ? 'In Terminal…' : 'Install…'}
            </button>
          </div>
        )}
        {toolRun && (
          <>
            {toolRun.kind === 'install' && planFor(toolRun.tool) && (
              <p className="text-[11.5px] text-muted">
                <code className="font-mono text-body">{planFor(toolRun.tool)!.command}</code> —{' '}
                {planFor(toolRun.tool)!.note}
              </p>
            )}
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-md border border-line-subtle bg-sunken p-3 font-mono text-[11.5px] leading-relaxed text-body">
              {toolLog ||
                (toolRun.kind === 'install' ? 'Starting…' : 'Opening your browser to sign in…')}
            </pre>
          </>
        )}
        {plans.length === 0 && cliStatuses.some((c) => !c.found) && (
          <p className="text-[11.5px] text-muted">
            One-click install is macOS-only for now — the command is shown beside each tool.
          </p>
        )}
        {cliStatuses.length === 0 && <p className="text-[13px] text-muted">Checking…</p>}
      </section>

      <div className="section-label mb-3">Connect your tools</div>
      <section
        id={FEATURE1_CARD_ID}
        className="card mb-7 flex flex-col gap-4 scroll-mt-4 px-[18px] py-4"
      >
        <div className="flex items-center gap-4">
          <span
            className={`mt-[7px] h-1.5 w-1.5 shrink-0 self-start rounded-full ${
              login.connected ? 'bg-go' : 'bg-dot-idle'
            }`}
          />
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-medium">
              Feature1 <span className="ml-1 text-[10px] text-faint">optional</span>
            </p>
            <p className="text-[12.5px] text-muted">
              {state.tenant
                ? 'Pull your user stories into the board and push pull requests back.'
                : 'Paste your Feature1 address to pull your user stories into mvpfy.'}
            </p>
          </div>
          {login.connected && state.tenant ? (
            <div className="flex shrink-0 items-center gap-3">
              <span className="font-mono text-[11.5px] text-body">{state.tenant.host}</span>
              <button
                onClick={() => void login.connect()}
                disabled={login.status === 'waiting'}
                className="link text-[11.5px] disabled:opacity-50"
              >
                {login.status === 'waiting' ? 'Connecting…' : 'Reconnect'}
              </button>
              <button
                onClick={login.disconnect}
                className="text-[11.5px] text-muted hover:text-ink"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              <input
                value={login.address}
                onChange={(e) => login.setAddress(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void login.connect()}
                placeholder="acme.feature1.ai"
                spellCheck={false}
                className="h-[30px] w-48 rounded-md border border-line px-2.5 font-mono text-[12px] outline-none focus:border-muted"
              />
              <button
                onClick={() => void login.connect()}
                disabled={login.status === 'waiting' || !login.address.trim()}
                className="btn-primary h-[30px] px-3 text-[12.5px] disabled:opacity-50"
              >
                {login.status === 'waiting'
                  ? 'Checking…'
                  : login.token.trim()
                    ? 'Verify and connect'
                    : 'Sign in'}
              </button>
            </div>
          )}
        </div>
        {!login.connected && (
          <label className="block text-[12px]">
            Personal Feature1 token
            <input
              type="password"
              autoComplete="off"
              value={login.token}
              onChange={(e) => login.setToken(e.target.value)}
              disabled={login.status === 'waiting'}
              placeholder="Paste your personal token after browser sign-in"
              className="mt-1 block h-[34px] w-full rounded-md border border-line px-2.5"
            />
          </label>
        )}
        {login.notice && (
          <p role="status" className="text-[12px] text-muted">
            {login.notice}
          </p>
        )}
        {login.status === 'error' && login.error && (
          <p className="text-[12.5px] text-danger">{login.error}</p>
        )}
        <div className="border-t border-line-subtle" />
        <div className="flex items-center gap-4">
          <span
            className={`mt-[7px] h-1.5 w-1.5 shrink-0 self-start rounded-full ${
              gh?.authenticated ? 'bg-go' : 'bg-dot-idle'
            }`}
          />
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-medium">GitHub</p>
            <p className="text-[12.5px] text-muted">
              Clone private repositories, open pull requests.
            </p>
          </div>
          {gh?.authenticated ? (
            <span className="flex items-center gap-1.5 text-xs text-go">
              <span className="h-1.5 w-1.5 rounded-full bg-go" />
              connected
            </span>
          ) : (
            <span className="text-xs text-muted">
              not signed in — use <span className="text-body">Sign in</span> under Required tools
            </span>
          )}
        </div>
      </section>

      <div className="section-label mb-3">Agent</div>
      <section className="card mb-7 flex flex-col gap-4 px-[18px] py-4">
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-medium">Default agent</p>
            <p className="text-[12.5px] text-muted">Which CLI implements stories and bootstraps.</p>
          </div>
          <select
            value={state.settings.defaultAgent}
            onChange={(e) =>
              updateState((prev) => ({
                ...prev,
                settings: { ...prev.settings, defaultAgent: e.target.value as AgentKind },
              }))
            }
            className="h-[34px] rounded-md border border-line bg-surface px-2.5 text-[13px]"
          >
            <option value="claude">Claude Code</option>
            <option value="codex">Codex CLI</option>
          </select>
        </div>
        <div className="border-t border-line-subtle" />
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-medium">Claude model</p>
            <p className="text-[12.5px] text-muted">
              Used only when the default agent is Claude Code. Leave on default to use whatever{' '}
              <code className="font-mono">claude</code> is already set to.
            </p>
          </div>
          <ModelPicker
            value={state.settings.claudeModel}
            models={models.claude}
            onChange={(claudeModel) =>
              updateState((prev) => ({ ...prev, settings: { ...prev.settings, claudeModel } }))
            }
          />
        </div>
        <div className="border-t border-line-subtle" />
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-medium">Codex model</p>
            <p className="text-[12.5px] text-muted">Used only when the default agent is Codex.</p>
          </div>
          <ModelPicker
            value={state.settings.codexModel}
            models={models.codex}
            onChange={(codexModel) =>
              updateState((prev) => ({ ...prev, settings: { ...prev.settings, codexModel } }))
            }
          />
        </div>
      </section>

      <div className="section-label mb-3">Appearance</div>
      <section className="card mb-7 flex items-center gap-4 px-[18px] py-4">
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-medium">Theme</p>
          <p className="text-[12.5px] text-muted">
            System follows your computer as it switches between light and dark.
          </p>
        </div>
        <div
          role="radiogroup"
          aria-label="Theme"
          className="flex shrink-0 gap-0.5 rounded-lg border border-line bg-sunken p-0.5"
        >
          {(
            [
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'system', label: 'System', icon: Monitor },
            ] as const
          ).map((option) => {
            const chosen = (state.settings.theme ?? 'dark') === option.id;
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                role="radio"
                aria-checked={chosen}
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, theme: option.id },
                  }))
                }
                className={`flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] ${
                  chosen
                    ? 'bg-raised font-medium text-ink shadow-card'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Icon size={13} strokeWidth={1.7} aria-hidden />
                {option.label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="section-label mb-3">New products</div>
      <section className="card flex flex-col gap-2 px-[18px] py-4">
        <p className="text-[13.5px] font-medium">Built with</p>
        <p className="text-[12.5px] text-muted">
          Only used for a project whose repository is still empty. Once there is code, mvpfy reads
          it and matches what is already there — this is never consulted again.
        </p>
        <input
          value={state.settings.defaultStack}
          onChange={(e) =>
            updateState((prev) => ({
              ...prev,
              settings: { ...prev.settings, defaultStack: e.target.value },
            }))
          }
          placeholder={DEFAULT_STACK}
          spellCheck={false}
          className="h-[34px] rounded-md border border-line bg-surface px-[11px] text-[12.5px] outline-none placeholder:text-faint focus:border-muted"
        />
        <p className="text-xs text-muted">
          Leave it blank to use the default. Change it before the first story is implemented — after
          that the code decides.
        </p>
      </section>

      <div className="section-label mb-3">Workspace</div>
      <section className="card flex flex-col gap-2 px-[18px] py-4">
        <p className="text-[13.5px] font-medium">Projects folder</p>
        <div className="flex h-[34px] items-center rounded-md border border-line bg-sunken px-[11px] font-mono text-[12.5px] text-body">
          ~/.mvpfy/projects
        </div>
        <p className="text-xs text-muted">
          Each project takes the next free port when it is bootstrapped.
        </p>
      </section>

      <div className="section-label mb-3 mt-7">mvpfy Cloud</div>
      <CloudCard />

      <div className="section-label mb-3 mt-7">About</div>
      <section className="card flex flex-col gap-3 px-[18px] py-4">
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-medium">
              mvpfy <span className="font-mono text-[12.5px] text-body">{version || '—'}</span>
            </p>
            <p className="text-[12.5px] text-muted">{updateLine}</p>
          </div>
          {/* Downloaded: the only thing left is the restart, so that is the
              button. Every platform downloads on its own now, so "available"
              means the download has not finished or did not happen — then the
              button hands over the file itself rather than leaving them stuck
              on a version they have been told is old. */}
          {update?.kind === 'downloaded' ? (
            <button
              onClick={() => installUpdate()}
              className="btn-primary h-[30px] shrink-0 px-3 text-[12.5px]"
            >
              Restart to update
            </button>
          ) : update?.kind === 'available' ? (
            <button
              onClick={() =>
                openExternal(update.version ? macInstallerUrl(update.version) : RELEASES_URL)
              }
              className="btn-primary h-[30px] shrink-0 px-3 text-[12.5px]"
            >
              Download {update.version ?? ''}
              <ArrowUpRight
                size={12}
                strokeWidth={1.8}
                className="ml-0.5 inline-block align-[-1px]"
                aria-hidden
              />
            </button>
          ) : (
            <button
              onClick={checkForUpdates}
              disabled={checking}
              className="btn-secondary h-[30px] shrink-0 px-3 text-[12.5px] disabled:opacity-50"
            >
              {checking ? 'Checking…' : 'Check for updates'}
            </button>
          )}
          <button
            onClick={() => openExternal(RELEASES_URL)}
            className="link shrink-0 text-[12.5px]"
          >
            Release notes
            <ArrowUpRight
              size={12}
              strokeWidth={1.8}
              className="ml-0.5 inline-block align-[-1px]"
              aria-hidden
            />
          </button>
        </div>
      </section>
    </div>
  );
}

/**
 * Pick a model, from what the CLI itself advertises.
 *
 * Neither agent can list its models, so this is whatever their --help names.
 * When that comes back empty the field stays free text rather than offering a
 * guess: a wrong list is worse than no list, since it would hide the model the
 * user actually wants.
 */
function ModelPicker({
  value,
  models,
  onChange,
}: {
  value: string;
  models: string[];
  onChange: (value: string) => void;
}) {
  // A state file written before this setting existed has no value at all;
  // treat that as the default rather than as a model named "undefined".
  const current = value ?? '';
  const known = current === '' || models.includes(current);
  const [custom, setCustom] = useState(false);
  const typing = custom || !known;

  if (models.length === 0 || typing) {
    return (
      <input
        value={current}
        onChange={(e) => onChange(e.target.value.trim())}
        onBlur={() => setCustom(false)}
        placeholder="default"
        spellCheck={false}
        autoFocus={custom}
        className="h-[34px] w-44 shrink-0 rounded-md border border-line px-[11px] font-mono text-[12.5px] outline-none placeholder:text-faint focus:border-muted"
      />
    );
  }
  return (
    <select
      value={current}
      onChange={(e) => {
        if (e.target.value === '__custom__') {
          setCustom(true);
          return;
        }
        onChange(e.target.value);
      }}
      className="h-[34px] w-44 shrink-0 rounded-md border border-line bg-surface px-2 font-mono text-[12.5px]"
    >
      <option value="">default</option>
      {models.map((m) => (
        <option key={m} value={m}>
          {m}
        </option>
      ))}
      <option value="__custom__">Other…</option>
    </select>
  );
}

/**
 * mvpfy Cloud, always here and never pushed, with the switch that turns the
 * suggestions elsewhere in the app off (lib/cloudNudge). Only a link.
 */
function CloudCard() {
  const [off, setOff] = useState(cloudNudgesOff());
  return (
    <section className="card flex flex-col gap-3 px-[18px] py-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-medium">Feature1&apos;s software factory</p>
          <p className="mt-0.5 text-[12.5px] text-muted">
            The same loop for a whole team: features planned in Feature1 are built by hosted
            runners, checked and opened as pull requests, with a test link everyone can try. Paid as
            you go; this app stays free.
          </p>
        </div>
        <button
          onClick={() => void window.mvpfy.openExternal(cloudCallUrl('settings'))}
          className="btn-secondary h-8 shrink-0 px-3.5"
        >
          Book a call
        </button>
      </div>
      <label className="flex items-center gap-2 text-[12.5px] text-body">
        <input
          type="checkbox"
          checked={!off}
          onChange={(e) => {
            setCloudNudgesOff(!e.target.checked);
            setOff(!e.target.checked);
          }}
        />
        Suggest mvpfy Cloud on large features and after a pull request
      </label>
    </section>
  );
}
