import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { LoadingState } from '@/components/LoadingState';
import { ThemeToggle } from '@/components/ThemeToggle';
import { FileText, Eye } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function SharedReadme() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      const { data: readme, error } = await supabase
        .from('shared_readmes' as any)
        .select('*')
        .eq('slug', slug)
        .single();
      if (!error && readme) {
        setData(readme);
      }
      setLoading(false);
    })();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <LoadingState />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="specimen-sheet rounded-lg p-8 text-center space-y-3 max-w-md w-full">
          <FileText className="w-10 h-10 mx-auto text-muted-foreground" />
          <h1 className="font-display text-xl font-bold text-foreground">README not found</h1>
          <p className="text-sm text-muted-foreground">This link may have expired or been removed.</p>
          <div className="pt-2">
            <Link to="/" className="text-sm font-medium text-primary hover:underline underline-offset-4">
              Return to README.gen
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link to="/" className="font-display font-bold text-base text-foreground hover:text-primary transition-colors">
              README.gen
            </Link>
            <span className="text-border">/</span>
            <span className="font-mono text-sm font-medium text-foreground truncate">{data.repo_name}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums">
              <Eye className="w-3.5 h-3.5" />
              {data.views}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {data.branding?.logo_url && (
          <div className="mb-6 flex justify-center">
            <img src={data.branding.logo_url} alt="Logo" className="max-h-14 rounded" />
          </div>
        )}
        <article className="specimen-sheet rounded-lg p-6 sm:p-10 markdown-preview">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.readme_content}</ReactMarkdown>
        </article>
        {data.branding?.footer && (
          <div className="mt-6 text-center text-xs text-muted-foreground">{data.branding.footer}</div>
        )}
      </main>
    </div>
  );
}
