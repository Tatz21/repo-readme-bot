import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Github, ArrowRight, Loader2 } from 'lucide-react';

interface RepoInputProps {
  onGenerate: (url: string) => void;
  isLoading: boolean;
}

export function RepoInput({ onGenerate, isLoading }: RepoInputProps) {
  const [url, setUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onGenerate(url.trim());
    }
  };

  const placeholderExamples = [
    'https://github.com/facebook/react',
    'https://github.com/vercel/next.js',
    'https://github.com/tailwindlabs/tailwindcss',
  ];

  return (
    <div className="w-full space-y-3">
      <form onSubmit={handleSubmit}>
        <div className="specimen-sheet rounded-lg p-1.5 transition-all duration-200 focus-within:border-foreground/60 focus-within:ring-2 focus-within:ring-primary/15">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
            <div className="flex items-center flex-1 min-w-0">
              <div className="pl-3 pr-1 text-muted-foreground shrink-0">
                <Github className="w-4 h-4" />
              </div>
              <Input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://github.com/owner/repository"
                aria-label="GitHub repository URL"
                className="flex-1 border-0 bg-transparent text-foreground font-mono text-sm placeholder:text-muted-foreground/70 focus-visible:ring-0 focus-visible:ring-offset-0 h-11 px-2.5"
                disabled={isLoading}
              />
            </div>
            <Button
              type="submit"
              variant="default"
              size="lg"
              disabled={!url.trim() || isLoading}
              className="w-full sm:w-auto sm:min-w-[144px] h-11 rounded-md font-medium px-5"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating</span>
                </>
              ) : (
                <>
                  <span>Generate README</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground font-medium">Examples:</span>
        {placeholderExamples.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setUrl(example)}
            className="px-2.5 py-1 rounded-md bg-card border border-border text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors font-mono text-[11px] truncate max-w-[180px] sm:max-w-none"
            disabled={isLoading}
          >
            {example.replace('https://github.com/', '')}
          </button>
        ))}
      </div>
    </div>
  );
}
