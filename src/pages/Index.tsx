import { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { RepoInput } from '@/components/RepoInput';
import { ReadmePreview } from '@/components/ReadmePreview';
import { LoadingState } from '@/components/LoadingState';
import { StyleOptions, defaultOptions, type ReadmeOptions } from '@/components/StyleOptions';
import { TemplatePresets } from '@/components/TemplatePresets';
import { ShareDialog } from '@/components/ShareDialog';
import { BulkGenerator } from '@/components/BulkGenerator';
import { ReadmeScore } from '@/components/ReadmeScore';
import { ImportReadme } from '@/components/ImportReadme';
import { SectionEditor } from '@/components/SectionEditor';
import { useToast } from '@/hooks/use-toast';
import {
  Settings2,
  RefreshCw,
  Share2,
  Layers,
  BarChart3,
  Upload,
  History as HistoryIcon,
  ArrowUpRight,
  Copy,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ThemeToggle';

interface RepoInfo {
  name: string;
  owner: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  url: string;
}

const SPECIMEN_MARKDOWN = `# telemetry-sdk

Lightweight OpenTelemetry collector & trace exporter for Node.js services.

![License](https://img.shields.io/badge/license-MIT-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6)

## Installation

\`\`\`bash
npm install @acme/telemetry-sdk
\`\`\`

## Quick Start

\`\`\`ts
import { initTelemetry } from '@acme/telemetry-sdk';

initTelemetry({
  serviceName: 'checkout-api',
  sampleRate: 0.25,
});
\`\`\`

## Project Structure

\`\`\`text
src/
├── exporters/   # OTLP & console transports
├── samplers/    # Head & tail-based sampling
└── index.ts     # Public entry point
\`\`\``;

export default function Index() {
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [readme, setReadme] = useState<string>('');
  const [repoInfo, setRepoInfo] = useState<RepoInfo | null>(null);
  const [options, setOptions] = useState<ReadmeOptions>(defaultOptions);
  const [showOptions, setShowOptions] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [showScore, setShowScore] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingSection, setEditingSection] = useState<{ title: string; content: string } | null>(null);
  const [lastUrl, setLastUrl] = useState<string>('');
  const [specimenTab, setSpecimenTab] = useState<'rendered' | 'source'>('rendered');
  const [specimenCopied, setSpecimenCopied] = useState(false);

  const { toast } = useToast();
  const location = useLocation();

  // Restore from history navigation
  useEffect(() => {
    const state = location.state as any;
    if (state?.readme && state?.repoInfo) {
      setReadme(state.readme);
      setRepoInfo(state.repoInfo);
      setLastUrl(state.repoInfo.url);
      window.history.replaceState({}, '');
    }
  }, [location.state]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === 'Enter' && lastUrl && !isLoading) {
        e.preventDefault();
        handleGenerate(lastUrl, true);
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === 'c' && readme) {
        e.preventDefault();
        navigator.clipboard.writeText(readme);
        toast({ title: 'Copied!', description: 'README copied to clipboard' });
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [lastUrl, isLoading, readme]);

  const handleGenerate = async (url: string, regenerate = false) => {
    setIsLoading(true);
    setIsStreaming(true);
    if (!regenerate) {
      setReadme('');
      setRepoInfo(null);
    }
    setLastUrl(url);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-readme`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({ repoUrl: url, options }),
        }
      );

      if (!response.ok) {
        let errorMsg = 'Failed to generate README';
        try {
          const d = await response.json();
          errorMsg = d.error || errorMsg;
        } catch {}
        throw new Error(errorMsg);
      }
      if (!response.body) throw new Error('No response body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let readmeContent = '';
      let updateTimer: number | null = null;

      const flushReadme = () => {
        setReadme(readmeContent);
        updateTimer = null;
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;

          try {
            const parsed = JSON.parse(jsonStr);
            if (parsed.type === 'info') {
              setRepoInfo(parsed.repoInfo);
            } else if (parsed.type === 'content') {
              readmeContent += parsed.text;
              if (!updateTimer) updateTimer = window.setTimeout(flushReadme, 50);
            } else if (parsed.type === 'error') {
              throw new Error(parsed.error);
            }
          } catch (e) {
            if (e instanceof SyntaxError) continue;
            throw e;
          }
        }
      }

      if (updateTimer) clearTimeout(updateTimer);
      if (readmeContent) {
        setReadme(readmeContent);
        toast({ title: regenerate ? 'README Regenerated!' : 'README Generated!' });
      }
    } catch (error) {
      console.error('Generation error:', error);
      toast({
        title: 'Generation Failed',
        description: error instanceof Error ? error.message : 'Something went wrong',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
    }
  };

  const handleOptionsChange = (newOptions: ReadmeOptions) => {
    setOptions(newOptions);
    toast({ title: 'Settings Updated', description: 'Generate again to apply' });
  };

  const handleTemplateSelect = (templateOptions: ReadmeOptions, label: string) => {
    setOptions(templateOptions);
    toast({ title: `${label} Template Applied` });
  };

  const handleReadmeUpdate = (newReadme: string) => setReadme(newReadme);

  const handleSectionEdit = (title: string, content: string) => {
    setEditingSection({ title, content });
  };

  const handleSectionEditUpdate = (newContent: string) => {
    if (!editingSection) return;
    const lines = readme.split('\n');
    const sections = parseIntoSections(readme);
    const section = sections.find((s) => s.title === editingSection.title);
    if (section) {
      const before = lines.slice(0, section.startIndex).join('\n');
      const after = lines.slice(section.endIndex + 1).join('\n');
      setReadme([before, newContent, after].filter(Boolean).join('\n'));
    }
    setEditingSection(null);
  };

  const copySpecimen = async () => {
    await navigator.clipboard.writeText(SPECIMEN_MARKDOWN);
    setSpecimenCopied(true);
    setTimeout(() => setSpecimenCopied(false), 1800);
  };

  const capabilities = [
    {
      tag: 'AST & Tree',
      title: 'Repository Structure Analysis',
      description:
        'Reads file trees, package manifests, languages, and entry points directly from public GitHub repositories.',
    },
    {
      tag: 'Streaming',
      title: 'Real-Time Markdown Synthesis',
      description:
        'Streams structured documentation token-by-token into a live rendered preview or raw markdown buffer.',
    },
    {
      tag: 'Per-Section',
      title: 'Targeted Section Editing',
      description:
        'Hover any heading in Preview mode to rewrite or regenerate that specific section with custom instructions.',
    },
    {
      tag: 'Quality Audit',
      title: 'README Completeness Score',
      description:
        'Evaluates clarity, installation steps, usage examples, and badge hygiene before you commit.',
    },
    {
      tag: 'Batch',
      title: 'Bulk Repository Processing',
      description:
        'Queue multiple repository URLs in one pass and export standardized documentation across an organization.',
      action: () => setShowBulk(true),
      actionLabel: 'Open Bulk',
    },
    {
      tag: 'Refine',
      title: 'Import Existing Markdown',
      description:
        'Bring an existing README.md into the editor to audit its score, edit individual sections, or share a clean link.',
      action: () => setShowImport(true),
      actionLabel: 'Import File',
    },
  ];

  const isWorkspaceActive = Boolean(readme || isLoading);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {showOptions && (
        <StyleOptions options={options} onChange={handleOptionsChange} onClose={() => setShowOptions(false)} />
      )}
      {showShare && repoInfo && (
        <ShareDialog
          readme={readme}
          repoName={repoInfo.name}
          repoUrl={repoInfo.url}
          branding={{ logo_url: '', footer: '' }}
          onClose={() => setShowShare(false)}
        />
      )}
      {showBulk && <BulkGenerator onClose={() => setShowBulk(false)} options={options} />}
      {showScore && <ReadmeScore readme={readme} repoName={repoInfo?.name || ''} onClose={() => setShowScore(false)} />}
      {showImport && (
        <ImportReadme
          onImport={(r) => {
            setReadme(r);
            setRepoInfo({
              name: 'Imported',
              owner: 'user',
              description: 'Imported README',
              language: '',
              stars: 0,
              forks: 0,
              url: '',
            });
          }}
          onClose={() => setShowImport(false)}
        />
      )}
      {editingSection && repoInfo && (
        <SectionEditor
          sectionTitle={editingSection.title}
          sectionContent={editingSection.content}
          repoInfo={repoInfo}
          onUpdate={handleSectionEditUpdate}
          onClose={() => setEditingSection(null)}
        />
      )}

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setReadme('');
              setRepoInfo(null);
            }}
            className="flex items-center gap-2.5 text-left group"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect x="3" y="2" width="18" height="20" rx="2" className="stroke-foreground" strokeWidth="1.75" />
              <path d="M7 8H17M7 12H14M7 16H11" className="stroke-foreground" strokeWidth="1.75" strokeLinecap="round" />
              <circle cx="17" cy="16" r="2.25" className="fill-primary" />
            </svg>
            <span className="font-display font-bold text-lg tracking-tight text-foreground">
              README<span className="text-primary">.gen</span>
            </span>
          </button>

          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              to="/history"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <HistoryIcon className="w-4 h-4" />
              <span className="hidden sm:inline">History</span>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowBulk(true)}
              className="gap-1.5 px-2.5 text-xs sm:text-sm text-muted-foreground hover:text-foreground"
            >
              <Layers className="w-4 h-4" />
              <span className="hidden sm:inline">Bulk</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowImport(true)}
              className="gap-1.5 px-2.5 text-xs sm:text-sm text-muted-foreground hover:text-foreground"
            >
              <Upload className="w-4 h-4" />
              <span className="hidden sm:inline">Import</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowOptions(true)}
              className="gap-1.5 px-2.5 sm:px-3 text-xs sm:text-sm"
            >
              <Settings2 className="w-4 h-4" />
              <span className="hidden sm:inline">Customize</span>
            </Button>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {!isWorkspaceActive ? (
          <>
            {/* First Viewport: Editorial Split Workbench */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-16 sm:pb-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                {/* Left Column: Thesis + Working Command Bar */}
                <div className="lg:col-span-7 space-y-7">
                  <div className="space-y-4">
                    <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
                      Documentation that ships with the code.
                    </h1>
                    <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                      Paste any public GitHub repository URL to inspect its structure, dependencies, and entry points—and stream a publication-grade{' '}
                      <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-secondary text-foreground">README.md</code>{' '}
                      in seconds.
                    </p>
                  </div>

                  {/* Primary Action */}
                  <div className="space-y-4">
                    <RepoInput onGenerate={(url) => handleGenerate(url)} isLoading={isLoading} />

                    <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <TemplatePresets onSelect={handleTemplateSelect} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/70 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <span>Active style:</span>
                        <span className="font-mono font-medium text-foreground capitalize">{options.style}</span>
                        <button
                          type="button"
                          onClick={() => setShowOptions(true)}
                          className="text-primary font-medium hover:underline underline-offset-4"
                        >
                          Configure sections
                        </button>
                      </div>
                      <div className="hidden sm:flex items-center gap-4">
                        <span className="flex items-center gap-1.5">
                          <kbd className="px-1.5 py-0.5 rounded bg-secondary border border-border text-foreground font-mono text-[10px]">
                            ⌘ Enter
                          </kbd>
                          <span>Regenerate</span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          <kbd className="px-1.5 py-0.5 rounded bg-secondary border border-border text-foreground font-mono text-[10px]">
                            ⌘ ⇧ C
                          </kbd>
                          <span>Copy</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Live Specimen Sheet */}
                <div className="lg:col-span-5">
                  <div className="specimen-sheet rounded-lg overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-border bg-muted/50 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                        <span className="font-mono text-xs font-medium text-foreground truncate">
                          acme/telemetry-sdk — README.md
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <div className="flex items-center bg-secondary rounded p-0.5 border border-border">
                          <button
                            type="button"
                            onClick={() => setSpecimenTab('rendered')}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                              specimenTab === 'rendered'
                                ? 'bg-card text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => setSpecimenTab('source')}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                              specimenTab === 'source'
                                ? 'bg-card text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            Raw
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={copySpecimen}
                          aria-label="Copy specimen markdown"
                          className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                        >
                          {specimenCopied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {specimenTab === 'rendered' ? (
                      <div className="p-5 space-y-4 text-sm">
                        <div className="border-b border-border pb-3">
                          <h2 className="font-display text-xl font-bold text-foreground tracking-tight">
                            telemetry-sdk
                          </h2>
                          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                            Lightweight OpenTelemetry collector &amp; trace exporter for Node.js services.
                          </p>
                          <div className="flex flex-wrap gap-1.5 mt-2.5 font-mono text-[10px]">
                            <span className="px-2 py-0.5 rounded bg-secondary text-foreground border border-border">
                              license: MIT
                            </span>
                            <span className="px-2 py-0.5 rounded bg-secondary text-foreground border border-border">
                              TypeScript 5.8
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Installation
                          </h3>
                          <pre className="bg-code-bg border border-border rounded px-3 py-2 font-mono text-xs text-foreground overflow-x-auto">
                            npm install @acme/telemetry-sdk
                          </pre>
                        </div>

                        <div className="space-y-1.5">
                          <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Project Structure
                          </h3>
                          <pre className="bg-code-bg border border-border rounded px-3 py-2 font-mono text-[11px] leading-relaxed text-muted-foreground overflow-x-auto">
{`src/
├── exporters/   # OTLP & console transports
├── samplers/    # Head & tail-based sampling
└── index.ts     # Public entry point`}
                          </pre>
                        </div>
                      </div>
                    ) : (
                      <pre className="p-5 bg-code-bg font-mono text-[11px] leading-relaxed text-muted-foreground overflow-x-auto max-h-[340px] scrollbar-thin">
                        <code>{SPECIMEN_MARKDOWN}</code>
                      </pre>
                    )}

                    <div className="px-4 py-2 border-t border-border bg-muted/30 flex items-center justify-between text-[11px] font-mono text-muted-foreground">
                      <span>Sample specimen</span>
                      <span>7 sections · 100/100 score</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Editorial Workflow Strip */}
            <section className="border-t border-border bg-card/50">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x md:divide-border">
                  {[
                    {
                      step: '01',
                      title: 'Paste a repository URL',
                      description:
                        'Point README.gen at any public GitHub repository. We fetch metadata, language breakdown, and directory structure.',
                    },
                    {
                      step: '02',
                      title: 'Select tone & sections',
                      description:
                        'Start from a preset like React, Python, or CLI Tool, or toggle individual sections like Tech Stack and Contributing.',
                    },
                    {
                      step: '03',
                      title: 'Refine, score & ship',
                      description:
                        'Stream the markdown live, rewrite any section inline, check the quality score, and export or share via link.',
                    },
                  ].map((item, idx) => (
                    <div
                      key={item.step}
                      className={`space-y-2.5 ${idx === 0 ? 'md:pr-8' : idx === 1 ? 'md:px-8' : 'md:pl-8'}`}
                    >
                      <span className="font-mono text-xs font-semibold text-primary tabular-nums">{item.step}</span>
                      <h2 className="font-display text-lg font-semibold text-foreground tracking-tight">
                        {item.title}
                      </h2>
                      <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Capabilities Specification Index */}
            <section className="border-t border-border">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
                  <div className="lg:col-span-4 lg:sticky lg:top-24 self-start space-y-3">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                      Built for maintainers who treat their README as the front door.
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Every generated file follows clear GitHub-flavored markdown conventions—no filler prose, no broken badges, and full section-level control.
                    </p>
                  </div>

                  <div className="lg:col-span-8 divide-y divide-border border-t border-b border-border">
                    {capabilities.map((cap) => (
                      <div
                        key={cap.title}
                        className="py-5 sm:py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                      >
                        <div className="space-y-1.5 max-w-xl">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-secondary text-secondary-foreground border border-border">
                              {cap.tag}
                            </span>
                            <h3 className="font-display text-base font-semibold text-foreground">{cap.title}</h3>
                          </div>
                          <p className="text-sm text-muted-foreground leading-relaxed">{cap.description}</p>
                        </div>

                        {cap.action && (
                          <button
                            type="button"
                            onClick={cap.action}
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline underline-offset-4 shrink-0 self-start sm:mt-1"
                          >
                            <span>{cap.actionLabel}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </>
        ) : (
          /* Active Operate Workspace */
          <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
              <div className="flex-1 min-w-0">
                <RepoInput onGenerate={(url) => handleGenerate(url)} isLoading={isLoading} />
              </div>
            </div>

            {readme && !isLoading && lastUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground">
                  Style: <span className="text-foreground capitalize">{options.style}</span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setShowOptions(true)} className="gap-1.5">
                    <Settings2 className="w-3.5 h-3.5" />
                    Settings
                  </Button>
                  <Button variant="default" size="sm" onClick={() => handleGenerate(lastUrl, true)} className="gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5" />
                    Regenerate
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setShowShare(true)} className="gap-1.5">
                    <Share2 className="w-3.5 h-3.5" />
                    Share
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setShowScore(true)} className="gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5" />
                    Score
                  </Button>
                </div>
              </div>
            )}

            {isLoading && !readme && <LoadingState />}
            {readme && repoInfo && (
              <ReadmePreview
                readme={readme}
                repoInfo={repoInfo}
                onReadmeUpdate={handleReadmeUpdate}
                isStreaming={isStreaming}
                onSectionEdit={handleSectionEdit}
              />
            )}
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-foreground">README.gen</span>
            <span>·</span>
            <span>AI-powered GitHub documentation</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/history" className="hover:text-foreground transition-colors">
              History
            </Link>
            <button type="button" onClick={() => setShowBulk(true)} className="hover:text-foreground transition-colors">
              Bulk
            </button>
            <button type="button" onClick={() => setShowImport(true)} className="hover:text-foreground transition-colors">
              Import
            </button>
            <button type="button" onClick={() => setShowOptions(true)} className="hover:text-foreground transition-colors">
              Customize
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Helper to parse sections (duplicated for use in handleSectionEditUpdate)
function parseIntoSections(readme: string) {
  const sections: { title: string; startIndex: number; endIndex: number }[] = [];
  const lines = readme.split('\n');
  let current: { title: string; startIndex: number; endIndex: number } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^(#{1,3})\s+(.+)$/);
    if (match) {
      if (current) {
        current.endIndex = i - 1;
        sections.push(current);
      }
      current = { title: match[2].replace(/[^\w\s]/g, '').trim(), startIndex: i, endIndex: i };
    }
  }
  if (current) {
    current.endIndex = lines.length - 1;
    sections.push(current);
  }
  return sections;
}
